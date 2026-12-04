import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import type { IAdmissionLookupPort } from '../../../platform/admission-lookup/admission-lookup.port.js'
import type { IStudentLookupPort } from '../../../platform/student-lookup/student-lookup.port.js'
import { PayerDirectoryService } from './payer-directory.service.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

function makeBill(
  overrides: Partial<StudentBillRecord> & {
    id: string
    payerUserId: string
    payerKind: 'STUDENT' | 'APPLICANT'
  },
): StudentBillRecord {
  return {
    billNumber: `INV-${overrides.id}`,
    payerNameSnapshot: 'Snapshot Name',
    payerCodeSnapshot: 'SNAP-001',
    admissionApplicationId: null,
    studentId: null,
    academicYearId: 'ay-1',
    semesterId: null,
    periodYear: 2026,
    periodMonth: 12,
    issueDate: NOW,
    dueDate: NOW,
    isOpeningBalance: false,
    feePackageId: null,
    totalAmountCents: 150_000_00n,
    waivedAmountCents: 0n,
    writtenOffAmountCents: 0n,
    paidAmountCents: 0n,
    status: 'OPEN',
    maxInstallmentSemesters: null,
    note: null,
    voidReason: null,
    issueJournalEntryId: 'je-1',
    createdBy: 'actor-1',
    createdAt: NOW,
    updatedAt: NOW,
    items: [],
    adjustments: [],
    ...overrides,
  }
}

function createHarness() {
  const studentLookup: IStudentLookupPort = {
    searchStudents: vi.fn().mockResolvedValue([]),
    findStudentIdByUserId: vi.fn().mockResolvedValue(null),
    listByIds: vi.fn().mockResolvedValue([]),
    searchEnrollments: vi.fn().mockResolvedValue([]),
  }
  const admissionLookup: IAdmissionLookupPort = {
    listApplications: vi.fn().mockResolvedValue([]),
    findByUserIds: vi.fn().mockResolvedValue([]),
  }
  const service = new PayerDirectoryService(studentLookup, admissionLookup)
  return { service, studentLookup, admissionLookup }
}

describe('PayerDirectoryService', () => {
  it('batch-resolves STUDENT bills carrying studentId via listByIds without searchStudents or findStudentIdByUserId', async () => {
    const { service, studentLookup, admissionLookup } = createHarness()
    vi.mocked(studentLookup.listByIds).mockResolvedValue([
      {
        id: 'stu-1',
        userId: 'user-stu-1',
        nis: '241001',
        fullName: 'Santri Satu',
      },
      {
        id: 'stu-2',
        userId: 'user-stu-2',
        nis: '241002',
        fullName: 'Santri Dua',
      },
    ])

    const map = await service.resolveForBills([
      makeBill({
        id: 'b1',
        payerUserId: 'user-stu-1',
        payerKind: 'STUDENT',
        studentId: 'stu-1',
      }),
      makeBill({
        id: 'b2',
        payerUserId: 'user-stu-2',
        payerKind: 'STUDENT',
        studentId: 'stu-2',
      }),
    ])

    expect(studentLookup.listByIds).toHaveBeenCalledWith(['stu-1', 'stu-2'])
    expect(studentLookup.searchStudents).not.toHaveBeenCalled()
    expect(studentLookup.findStudentIdByUserId).not.toHaveBeenCalled()
    expect(admissionLookup.findByUserIds).not.toHaveBeenCalled()
    expect(map.get('user-stu-1')).toMatchObject({
      payerKind: 'STUDENT',
      name: 'Santri Satu',
      nis: '241001',
      studentId: 'stu-1',
    })
    expect(map.get('user-stu-2')?.nis).toBe('241002')
  })

  it('resolves APPLICANT arrears via admissionLookup.findByUserIds first with zero findStudentIdByUserId or searchStudents calls', async () => {
    const { service, studentLookup, admissionLookup } = createHarness()
    vi.mocked(admissionLookup.findByUserIds).mockResolvedValue([
      {
        id: 'app-1',
        userId: 'user-app-1',
        registrationNumber: 'PPDB-2026-0001',
        fullName: 'Calon Santri A',
        status: 'ACCEPTED',
        waveId: 'wave-1',
        waveName: 'Gelombang 1',
        targetGradeId: null,
      },
      {
        id: 'app-2',
        userId: 'user-app-2',
        registrationNumber: 'PPDB-2026-0002',
        fullName: 'Calon Santri B',
        status: 'ACCEPTED',
        waveId: 'wave-1',
        waveName: 'Gelombang 1',
        targetGradeId: null,
      },
    ])

    const map = await service.resolveForBills([
      makeBill({
        id: 'b-app-1',
        payerUserId: 'user-app-1',
        payerKind: 'APPLICANT',
        admissionApplicationId: 'app-1',
      }),
      makeBill({
        id: 'b-app-2',
        payerUserId: 'user-app-2',
        payerKind: 'APPLICANT',
        admissionApplicationId: 'app-2',
      }),
    ])

    expect(admissionLookup.findByUserIds).toHaveBeenCalledWith([
      'user-app-1',
      'user-app-2',
    ])
    expect(studentLookup.findStudentIdByUserId).not.toHaveBeenCalled()
    expect(studentLookup.searchStudents).not.toHaveBeenCalled()
    expect(studentLookup.listByIds).not.toHaveBeenCalled()
    expect(map.get('user-app-1')).toMatchObject({
      payerKind: 'APPLICANT',
      name: 'Calon Santri A',
      registrationNumber: 'PPDB-2026-0001',
      waveName: 'Gelombang 1',
    })
  })

  it('uses targeted findStudentIdByUserId and listByIds only for STUDENT bills missing studentId', async () => {
    const { service, studentLookup, admissionLookup } = createHarness()
    vi.mocked(studentLookup.findStudentIdByUserId).mockResolvedValue('stu-9')
    vi.mocked(studentLookup.listByIds).mockResolvedValue([
      {
        id: 'stu-9',
        userId: 'user-stu-9',
        nis: '241009',
        fullName: 'Santri Tanpa ID',
      },
    ])

    const map = await service.resolveForBills([
      makeBill({
        id: 'b-missing-id',
        payerUserId: 'user-stu-9',
        payerKind: 'STUDENT',
        studentId: null,
      }),
    ])

    expect(studentLookup.searchStudents).not.toHaveBeenCalled()
    expect(studentLookup.findStudentIdByUserId).toHaveBeenCalledWith(
      'user-stu-9',
    )
    expect(studentLookup.listByIds).toHaveBeenCalledWith(['stu-9'])
    expect(admissionLookup.findByUserIds).not.toHaveBeenCalled()
    expect(map.get('user-stu-9')?.nis).toBe('241009')
  })

  it('findOptionalStudentByUserId never calls searchStudents and fetches a single student via findStudentIdByUserId + listByIds', async () => {
    const { service, studentLookup, admissionLookup } = createHarness()
    vi.mocked(studentLookup.findStudentIdByUserId).mockResolvedValueOnce(
      'stu-1',
    )
    vi.mocked(studentLookup.listByIds).mockResolvedValueOnce([
      {
        id: 'stu-1',
        userId: 'user-stu-1',
        nis: '241001',
        fullName: 'Santri Tunggal',
      },
    ])

    const found = await service.findOptionalStudentByUserId('user-stu-1')
    expect(found).toMatchObject({
      id: 'stu-1',
      userId: 'user-stu-1',
      nis: '241001',
      fullName: 'Santri Tunggal',
    })
    expect(studentLookup.findStudentIdByUserId).toHaveBeenCalledWith(
      'user-stu-1',
    )
    expect(studentLookup.listByIds).toHaveBeenCalledWith(['stu-1'])
    expect(studentLookup.searchStudents).not.toHaveBeenCalled()
    expect(admissionLookup.findByUserIds).not.toHaveBeenCalled()

    vi.mocked(studentLookup.findStudentIdByUserId).mockResolvedValueOnce(null)
    const missing = await service.findOptionalStudentByUserId('user-unknown')
    expect(missing).toBeNull()
    expect(studentLookup.searchStudents).not.toHaveBeenCalled()
  })

  it('findOptionalPayerByUserId resolves single student or applicant without loading full catalog', async () => {
    const { service, studentLookup, admissionLookup } = createHarness()
    vi.mocked(studentLookup.findStudentIdByUserId).mockResolvedValueOnce(null)
    vi.mocked(admissionLookup.findByUserIds).mockResolvedValueOnce([
      {
        id: 'app-7',
        userId: 'user-app-7',
        registrationNumber: 'PPDB-2026-0007',
        fullName: 'Pendaftar Tunggal',
        status: 'ACCEPTED',
        waveId: 'w-1',
        waveName: 'Gelombang 2',
        targetGradeId: null,
      },
    ])

    const entry = await service.findOptionalPayerByUserId('user-app-7')
    expect(entry).toMatchObject({
      userId: 'user-app-7',
      payerKind: 'APPLICANT',
      name: 'Pendaftar Tunggal',
      registrationNumber: 'PPDB-2026-0007',
    })
    expect(studentLookup.searchStudents).not.toHaveBeenCalled()
  })

  it('searchStudentsByQuery executes a single searchStudents query and indexes results by userId', async () => {
    const { service, studentLookup } = createHarness()
    vi.mocked(studentLookup.searchStudents).mockResolvedValue([
      {
        id: 'stu-1',
        userId: 'user-stu-1',
        nis: '241001',
        nisn: '001',
        status: 'ACTIVE',
        gradeId: 'g-1',
        gradeName: 'Kelas 7',
        fullName: 'Ahmad',
      },
    ])

    const res = await service.searchStudentsByQuery('Ahmad')
    expect(studentLookup.searchStudents).toHaveBeenCalledTimes(1)
    expect(studentLookup.searchStudents).toHaveBeenCalledWith({
      search: 'Ahmad',
      limit: 1000,
    })
    expect(res.userIds).toEqual(['user-stu-1'])
    expect(res.byUserId.get('user-stu-1')?.gradeName).toBe('Kelas 7')
  })
})
