import { ForbiddenException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { IAttendanceRepository } from '../../../../attendance/domain/repositories/attendance.repository.js'
import type { IHomeroomRecordRepository } from '../../../domain/repositories/homeroom-record.repository.js'
import type { HomeroomRecordEntity } from '../../../domain/homeroom-record.types.js'
import type { IProfileLookupPort } from '../../../../platform/profile-lookup/profile-lookup.port.js'
import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { HomeroomAccessService } from '../../services/homeroom-access.service.js'
import { GetHomeroomDataUseCase } from './get-homeroom-data.use-case.js'

const caller = { id: 'user-1', permissions: ['homeroom-records.read'] }

function savedRecord(
  overrides: Partial<HomeroomRecordEntity> = {},
): HomeroomRecordEntity {
  return {
    enrollmentId: 'enr-1',
    extracurriculars: [],
    worshipConduct: null,
    moralConduct: null,
    diligence: null,
    discipline: null,
    neatness: null,
    cleanliness: null,
    sickDays: null,
    excusedDays: null,
    absentDays: null,
    homeroomNote: null,
    promotionStatus: null,
    promotionTarget: null,
    ...overrides,
  }
}

function build(options: {
  supervises?: boolean
  typeName?: string
  records?: HomeroomRecordEntity[]
}) {
  const supervisesClassroom = vi
    .fn()
    .mockResolvedValue(options.supervises ?? true)
  const academic = {
    findSemester: vi.fn().mockResolvedValue({
      id: 'sem-1',
      typeName: options.typeName ?? 'Genap',
      academicYearName: '2026/2027',
    }),
    supervisesClassroom,
    listAchievements: vi.fn().mockResolvedValue([
      {
        enrollmentId: 'enr-1',
        name: 'Juara MTQ',
        fieldName: 'Keagamaan',
        levelName: 'Kabupaten',
        rank: 'Juara 1',
      },
    ]),
  } as unknown as IAcademicLookupPort
  const employees = {
    findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
  } as unknown as IEmployeeIdentityReadPort
  const enrollmentLookup = {
    listByClassroom: vi.fn().mockResolvedValue([
      { id: 'enr-1', studentName: 'Ali', studentNis: '001' },
      { id: 'enr-2', studentName: 'Budi', studentNis: '002' },
    ]),
  } as unknown as IEnrollmentLookupPort
  const records = {
    findByEnrollmentIds: vi.fn().mockResolvedValue(options.records ?? []),
    upsertMany: vi.fn(),
  } as unknown as IHomeroomRecordRepository
  const getStatusCounts = vi
    .fn()
    .mockResolvedValue({ sick: 2, excused: 1, absent: 3 })
  const attendance = { getStatusCounts } as unknown as IAttendanceRepository

  const useCase = new GetHomeroomDataUseCase(
    new HomeroomAccessService(employees, academic),
    academic,
    enrollmentLookup,
    records,
    attendance,
    {
      findByUserIds: vi.fn().mockResolvedValue([]),
    } as unknown as IProfileLookupPort,
    {
      cocurricularActivity: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
    } as unknown as PrismaService,
    { areEnrollmentsLocked: vi.fn().mockResolvedValue(false) } as never,
  )
  return { useCase, supervisesClassroom, getStatusCounts, records }
}

describe('GetHomeroomDataUseCase', () => {
  it('prefills absence from the attendance totals when nothing was saved', async () => {
    const { useCase } = build({ records: [] })

    const result = await useCase.execute(caller, 'class-7a', 'sem-1')

    expect(result.students[0]).toMatchObject({
      enrollmentId: 'enr-1',
      sickDays: 2,
      excusedDays: 1,
      absentDays: 3,
    })
  })

  it('keeps a saved absence value and prefills only the fields never saved', async () => {
    const { useCase, getStatusCounts } = build({
      records: [savedRecord({ enrollmentId: 'enr-1', sickDays: 5 })],
    })

    const result = await useCase.execute(caller, 'class-7a', 'sem-1')

    expect(result.students[0]).toMatchObject({
      sickDays: 5,
      excusedDays: 1,
      absentDays: 3,
    })
    expect(getStatusCounts).toHaveBeenCalledWith('enr-1')
  })

  it('skips the attendance read when every absence field was saved', async () => {
    const { useCase, getStatusCounts } = build({
      records: [
        savedRecord({
          enrollmentId: 'enr-1',
          sickDays: 0,
          excusedDays: 0,
          absentDays: 0,
        }),
        savedRecord({
          enrollmentId: 'enr-2',
          sickDays: 1,
          excusedDays: 1,
          absentDays: 1,
        }),
      ],
    })

    await useCase.execute(caller, 'class-7a', 'sem-1')

    expect(getStatusCounts).not.toHaveBeenCalled()
  })

  it('marks the even semester from its type name', async () => {
    const even = build({ typeName: 'Genap' })
    const odd = build({ typeName: 'Ganjil' })

    expect(
      (await even.useCase.execute(caller, 'class-7a', 'sem-1')).isEvenSemester,
    ).toBe(true)
    expect(
      (await odd.useCase.execute(caller, 'class-7a', 'sem-1')).isEvenSemester,
    ).toBe(false)
  })

  it('refuses another homeroom teacher with 403 and reads no records', async () => {
    const { useCase, records } = build({ supervises: false })

    await expect(
      useCase.execute(caller, 'class-8b', 'sem-1'),
    ).rejects.toBeInstanceOf(ForbiddenException)
    expect(records.findByEnrollmentIds).not.toHaveBeenCalled()
  })

  it('attaches the achievements of the term to their student', async () => {
    const { useCase } = build({})

    const result = await useCase.execute(caller, 'class-7a', 'sem-1')

    expect(result.students[0]?.achievements).toEqual([
      {
        name: 'Juara MTQ',
        note: 'Juara 1 · Kabupaten · Keagamaan',
        level: 'Kabupaten',
        rank: 'Juara 1',
        field: 'Keagamaan',
      },
    ])
    expect(result.students[1]?.achievements).toEqual([])
  })
})
