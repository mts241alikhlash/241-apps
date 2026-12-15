import { ForbiddenException } from '@nestjs/common'
import type { IAssessmentItemRepository } from '../../../../assessment/domain/repositories/assessment-item.repository.js'
import type { BulkUpsertStudentScoresUseCase } from '../../../../assessment/application/use-cases/bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { SaveManualScoresUseCase } from './save-manual-scores.use-case.js'

const records = [{ enrollmentId: 'e1', score: 85 }]

function build(options: { items?: object[]; teaches?: boolean } = {}) {
  const items = {
    findAllByTeachingAssignment: vi.fn().mockResolvedValue(options.items ?? []),
    create: vi.fn().mockResolvedValue({ id: 'item-new' }),
  }
  const bulk = { execute: vi.fn().mockResolvedValue([]) }
  const useCase = new SaveManualScoresUseCase(
    {
      findActiveSemester: vi.fn().mockResolvedValue({ id: 'sem-1' }),
      findSemester: vi.fn().mockResolvedValue({ id: 'sem-1' }),
      findTeachingAssignmentId: vi.fn().mockResolvedValue('ta-1'),
      listTeachingAssignmentsByEmployee: vi
        .fn()
        .mockResolvedValue(options.teaches === false ? [] : [{ id: 'ta-1' }]),
    } as unknown as IAcademicLookupPort,
    {
      findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
    } as unknown as IEmployeeIdentityReadPort,
    items as unknown as IAssessmentItemRepository,
    bulk as unknown as BulkUpsertStudentScoresUseCase,
    { ensureClassroomUnlocked: vi.fn().mockResolvedValue(undefined) } as never,
  )
  return { useCase, items, bulk }
}

const teacher = { id: 'u1', permissions: ['student-scores.update'] }
const input = {
  classroomId: 'c1',
  subjectId: 's1',
  semesterId: 'sem-1',
  records,
}

describe('SaveManualScoresUseCase', () => {
  it('creates the manual column once and stores the scores in it', async () => {
    const { useCase, items, bulk } = build()

    await useCase.execute(teacher, input)

    expect(items.create).toHaveBeenCalledWith(
      expect.objectContaining({
        teachingAssignmentId: 'ta-1',
        name: 'Nilai Akhir Manual',
        isFinalOverride: true,
        maxScore: 100,
      }),
    )
    expect(bulk.execute).toHaveBeenCalledWith(
      { assessmentItemId: 'item-new', records },
      'u1',
    )
  })

  it('reuses the existing manual column', async () => {
    const { useCase, items, bulk } = build({
      items: [{ id: 'item-1', isFinalOverride: true }],
    })

    await useCase.execute(teacher, input)

    expect(items.create).not.toHaveBeenCalled()
    expect(bulk.execute).toHaveBeenCalledWith(
      { assessmentItemId: 'item-1', records },
      'u1',
    )
  })

  it('refuses a teacher who does not teach the subject in the class', async () => {
    const { useCase, bulk } = build({ teaches: false })

    await expect(useCase.execute(teacher, input)).rejects.toThrow(
      ForbiddenException,
    )
    expect(bulk.execute).not.toHaveBeenCalled()
  })

  it('lets an admin who manages every score save it', async () => {
    const { useCase, bulk } = build({ teaches: false })

    await useCase.execute(
      { id: 'admin', permissions: ['student-scores.manage'] },
      input,
    )

    expect(bulk.execute).toHaveBeenCalled()
  })
})
