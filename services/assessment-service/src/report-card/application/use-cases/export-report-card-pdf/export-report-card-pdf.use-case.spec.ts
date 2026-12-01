import { BadRequestException, NotFoundException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { ISchoolUnitIdentityReadPort } from '../../../../platform/school-unit-identity/school-unit-identity.port.js'
import { IAttendanceRepository } from '../../../../attendance/domain/repositories/attendance.repository.js'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'
import { PdfService } from '../../services/pdf.service.js'
import { ExportReportCardPdfUseCase } from './export-report-card-pdf.use-case.js'
import { GetRaporFormatSettingsUseCase } from '../../../../rapor-format/application/use-cases/rapor-settings.use-case.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { IProfileLookupPort } from '../../../../platform/profile-lookup/profile-lookup.port.js'

vi.mock('../../services/pdf.service.js', () => ({
  PdfService: vi.fn(),
}))

describe('ExportReportCardPdfUseCase', () => {
  let useCase: ExportReportCardPdfUseCase

  const mockRepo = { findById: vi.fn() }
  const mockAttendanceRepository = { getStatusCounts: vi.fn() }
  const mockPdfService = { generatePdf: vi.fn() }
  const mockSchoolUnitIdentityReadPort = { findSchoolUnitProfile: vi.fn() }
  const mockGetSettings = { execute: vi.fn() }
  const mockAcademic = { findHomeroomSupervisor: vi.fn() }
  const mockProfiles = { findByUserIds: vi.fn(), findUserIdsByRole: vi.fn() }
  const mockEmployees = { findNumbers: vi.fn() }

  const baseReportCard = {
    id: 'rap-1',
    enrollmentId: 'enr-1',
    isPublished: true,
    employeeNote: 'A diligent student.',
    subjects: [
      {
        subjectId: 'subj-2',
        subjectCode: 'IPA',
        subjectName: 'IPA',
        score: 90,
        passingScore: 75,
        predicate: 'A',
        description: 'Sangat Baik',
        isComplete: true,
      },
    ],
    enrollment: {
      classroomId: 'cls-7a',
      semesterId: 'sem-2',
      student: { nis: '12345', user: { profile: { name: 'Budi' } } },
      classroom: { name: 'VII A' },
      semester: {
        type: { name: 'ODD' },
        academicYear: { name: '2025/2026' },
      },
    },
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportReportCardPdfUseCase,
        { provide: IReportCardRepository, useValue: mockRepo },
        { provide: IAttendanceRepository, useValue: mockAttendanceRepository },
        { provide: PdfService, useValue: mockPdfService },
        {
          provide: ISchoolUnitIdentityReadPort,
          useValue: mockSchoolUnitIdentityReadPort,
        },
        { provide: GetRaporFormatSettingsUseCase, useValue: mockGetSettings },
        { provide: IAcademicLookupPort, useValue: mockAcademic },
        { provide: IProfileLookupPort, useValue: mockProfiles },
        { provide: IEmployeeIdentityReadPort, useValue: mockEmployees },
      ],
    }).compile()

    useCase = module.get<ExportReportCardPdfUseCase>(ExportReportCardPdfUseCase)
    vi.clearAllMocks()

    mockAttendanceRepository.getStatusCounts.mockResolvedValue({
      sick: 0,
      excused: 0,
      absent: 0,
    })
    mockSchoolUnitIdentityReadPort.findSchoolUnitProfile.mockResolvedValue({
      name: 'MTs Persis 241',
      email: 'info@mts241alikhlash.sch.id',
      phone: null,
      address: 'Jl. Contoh No. 1',
    })
    mockGetSettings.execute.mockResolvedValue({
      printPlace: 'Bandung',
      printDate: '2026-12-19',
      subjectScale: [],
      conductScale: [],
    })
    mockPdfService.generatePdf.mockResolvedValue(Buffer.from('pdf'))
    mockAcademic.findHomeroomSupervisor.mockResolvedValue({
      employeeId: 'emp-siti',
      userId: 'user-siti',
    })
    mockProfiles.findUserIdsByRole.mockResolvedValue(['user-kepala'])
    mockProfiles.findByUserIds.mockImplementation((ids: string[]) =>
      Promise.resolve([
        {
          userId: ids[0],
          name: ids[0] === 'user-kepala' ? 'Pak Kepala' : 'Siti Aminah, S.Pd.',
        },
      ]),
    )
    mockEmployees.findNumbers.mockResolvedValue({ nip: '1980', nuptk: null })
  })

  it('signs with the homeroom teacher of the class', async () => {
    mockRepo.findById.mockResolvedValue(baseReportCard)

    await useCase.execute('rap-1')

    expect(mockAcademic.findHomeroomSupervisor).toHaveBeenCalledWith(
      'cls-7a',
      'sem-2',
    )
    const html = mockPdfService.generatePdf.mock.calls[0][0] as string
    expect(html).toContain('Siti Aminah, S.Pd.')
    expect(html).toContain('NIP: 1980')
  })

  it('leaves the homeroom signature blank when the class has no supervisor', async () => {
    mockRepo.findById.mockResolvedValue(baseReportCard)
    mockAcademic.findHomeroomSupervisor.mockResolvedValue(null)

    await useCase.execute('rap-1')

    const html = mockPdfService.generatePdf.mock.calls[0][0] as string
    expect(html).not.toContain('Siti Aminah')
  })

  it('should throw NotFoundException when the report card does not exist', async () => {
    mockRepo.findById.mockResolvedValue(null)

    await expect(useCase.execute('rap-missing')).rejects.toThrow(
      NotFoundException,
    )
    expect(mockAttendanceRepository.getStatusCounts).not.toHaveBeenCalled()
  })

  it('should throw BadRequestException when the report card is not published', async () => {
    mockRepo.findById.mockResolvedValue({
      ...baseReportCard,
      isPublished: false,
    })

    await expect(useCase.execute('rap-1')).rejects.toThrow(BadRequestException)
    expect(mockAttendanceRepository.getStatusCounts).not.toHaveBeenCalled()
  })

  it('reads attendance for the enrollment and generates a PDF', async () => {
    mockRepo.findById.mockResolvedValue(baseReportCard)

    const result = await useCase.execute('rap-1')

    expect(mockAttendanceRepository.getStatusCounts).toHaveBeenCalledWith(
      'enr-1',
    )
    expect(mockPdfService.generatePdf).toHaveBeenCalledWith(expect.any(String))
    expect(result).toEqual(Buffer.from('pdf'))
  })

  it('prints the stored lines rather than recalculating them', async () => {
    mockRepo.findById.mockResolvedValue(baseReportCard)

    await useCase.execute('rap-1')

    const html = mockPdfService.generatePdf.mock.calls[0][0] as string
    expect(html).toContain('IPA')
    expect(html).toContain('90.00')
    expect(html).toContain('Sangat Baik')
    expect(html).not.toContain('Matematika')
  })

  it('prints an empty subject table when the card was generated with no scores', async () => {
    mockRepo.findById.mockResolvedValue({ ...baseReportCard, subjects: [] })

    await expect(useCase.execute('rap-1')).resolves.toEqual(Buffer.from('pdf'))
  })

  it('should fall back to default school info when the school unit has not been set up', async () => {
    mockRepo.findById.mockResolvedValue(baseReportCard)
    mockSchoolUnitIdentityReadPort.findSchoolUnitProfile.mockResolvedValue(null)

    await useCase.execute('rap-1')

    const html = mockPdfService.generatePdf.mock.calls[0][0] as string
    expect(html).toContain('SIAKAD Sekolah')
  })

  it('prints the average, rank, school address and signers', async () => {
    mockRepo.findById.mockResolvedValue({
      ...baseReportCard,
      totalAverage: 90,
      rank: 2,
    })

    await useCase.execute('rap-1')

    const html = mockPdfService.generatePdf.mock.calls[0][0] as string
    expect(html).toContain('Jl. Contoh No. 1')
    expect(html).not.toContain('info@mts241alikhlash.sch.id')
    expect(html).toContain('90.00')
    expect(html).toContain('Pak Kepala')
    expect(html).toContain('Siti Aminah, S.Pd.')
  })
})
