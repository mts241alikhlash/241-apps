import { BadRequestException, ForbiddenException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { emptyHomeroomRecordValues } from '../../../domain/homeroom-record.types.js'
import type { IHomeroomRecordRepository } from '../../../domain/repositories/homeroom-record.repository.js'
import { HomeroomAccessService } from '../../services/homeroom-access.service.js'
import { SaveHomeroomDataUseCase } from './save-homeroom-data.use-case.js'
import type {
  SaveHomeroomDataInput,
  SaveHomeroomStudentInput,
} from './save-homeroom-data.input.js'

const caller = { id: 'user-1', permissions: ['homeroom-records.manage'] }

function student(
  enrollmentId: string,
  overrides: Partial<SaveHomeroomStudentInput> = {},
): SaveHomeroomStudentInput {
  return { enrollmentId, ...emptyHomeroomRecordValues(), ...overrides }
}

function build(options: { typeName?: string; supervises?: boolean }) {
  const academic = {
    findSemester: vi.fn().mockResolvedValue({
      id: 'sem-2',
      typeName: options.typeName ?? 'Genap',
      academicYearName: '2026/2027',
    }),
    supervisesClassroom: vi.fn().mockResolvedValue(options.supervises ?? true),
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
    upsertMany: vi.fn().mockResolvedValue(undefined),
    findByEnrollmentIds: vi.fn(),
  } as unknown as IHomeroomRecordRepository

  const useCase = new SaveHomeroomDataUseCase(
    new HomeroomAccessService(employees, academic),
    academic,
    enrollmentLookup,
    records,
    { ensureClassroomUnlocked: vi.fn().mockResolvedValue(undefined) } as never,
  )
  return { useCase, upsertMany: records.upsertMany as ReturnType<typeof vi.fn> }
}

const payload: SaveHomeroomDataInput = {
  semesterId: 'sem-2',
  students: [
    student('enr-1', {
      extracurriculars: [{ name: 'Pramuka', score: 85, grade: 'B' }],
      worshipConduct: 'A',
      sickDays: 1,
      homeroomNote: 'Rajin',
      cocurricularNote: 'Aktif projek',
      promotionStatus: 'PROMOTED',
      promotionTarget: 'VIII',
    }),
    student('enr-2', { absentDays: 0 }),
  ],
}

describe('SaveHomeroomDataUseCase', () => {
  it('saves every student record and reports the count', async () => {
    const { useCase, upsertMany } = build({})

    const result = await useCase.execute(caller, 'class-7a', payload)

    expect(result).toEqual({ saved: 2 })
    expect(upsertMany).toHaveBeenCalledWith(payload.students)
  })

  it('is idempotent: saving the same payload twice writes the same rows', async () => {
    const { useCase, upsertMany } = build({})

    await useCase.execute(caller, 'class-7a', payload)
    await useCase.execute(caller, 'class-7a', payload)

    expect(upsertMany.mock.calls[1]).toEqual(upsertMany.mock.calls[0])
  })

  it('refuses a student who is not enrolled in the class', async () => {
    const { useCase, upsertMany } = build({})

    await expect(
      useCase.execute(caller, 'class-7a', {
        semesterId: 'sem-2',
        students: [student('enr-9')],
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
    expect(upsertMany).not.toHaveBeenCalled()
  })

  it('refuses the same student twice in one payload', async () => {
    const { useCase, upsertMany } = build({})

    await expect(
      useCase.execute(caller, 'class-7a', {
        semesterId: 'sem-2',
        students: [student('enr-1'), student('enr-1')],
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
    expect(upsertMany).not.toHaveBeenCalled()
  })

  it('refuses kenaikan kelas in the odd semester', async () => {
    const { useCase, upsertMany } = build({ typeName: 'Ganjil' })

    await expect(
      useCase.execute(caller, 'class-7a', {
        semesterId: 'sem-2',
        students: [student('enr-1', { promotionStatus: 'PROMOTED' })],
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
    expect(upsertMany).not.toHaveBeenCalled()
  })

  it('allows kenaikan kelas in the even semester', async () => {
    const { useCase, upsertMany } = build({ typeName: 'Genap' })

    await useCase.execute(caller, 'class-7a', payload)

    expect(upsertMany).toHaveBeenCalled()
  })

  it('refuses another homeroom teacher with 403 and writes nothing', async () => {
    const { useCase, upsertMany } = build({ supervises: false })

    await expect(
      useCase.execute(caller, 'class-8b', payload),
    ).rejects.toBeInstanceOf(ForbiddenException)
    expect(upsertMany).not.toHaveBeenCalled()
  })
})
