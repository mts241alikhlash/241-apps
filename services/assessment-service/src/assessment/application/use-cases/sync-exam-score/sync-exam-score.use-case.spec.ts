import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IAssessmentItemRepository } from '../../../domain/repositories/assessment-item.repository.js'
import type { BulkUpsertStudentScoresUseCase } from '../bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'
import {
  raporItemNameOf,
  SyncExamScoreUseCase,
} from './sync-exam-score.use-case.js'

const score = {
  enrollmentId: 'enr-1',
  classroomId: 'cls-1',
  subjectId: 'sub-1',
  semesterId: 'sem-1',
  examTitle: 'ASTS MTK',
  eventName: 'Asesmen Sumatif Tengah Semester Ganjil',
  examType: 'MIDTERM',
  score: 80,
}

function build(options: {
  teachingAssignmentId: string | null
  items?: { id: string; name: string; type: AssessmentType }[]
}) {
  const items = {
    findAllByTeachingAssignment: vi.fn().mockResolvedValue(options.items ?? []),
    create: vi.fn().mockResolvedValue({ id: 'item-new' }),
  }
  const bulkUpsert = { execute: vi.fn().mockResolvedValue(undefined) }
  const useCase = new SyncExamScoreUseCase(
    {
      findTeachingAssignmentId: vi
        .fn()
        .mockResolvedValue(options.teachingAssignmentId),
    } as unknown as IAcademicLookupPort,
    items as unknown as IAssessmentItemRepository,
    bulkUpsert as unknown as BulkUpsertStudentScoresUseCase,
  )
  return { useCase, items, bulkUpsert }
}

describe('SyncExamScoreUseCase', () => {
  it('creates the period column of the rapor and writes the score into it', async () => {
    const { useCase, items, bulkUpsert } = build({
      teachingAssignmentId: 'ta-1',
    })

    await expect(useCase.execute(score)).resolves.toBe(true)

    expect(items.create).toHaveBeenCalledWith(
      expect.objectContaining({
        teachingAssignmentId: 'ta-1',
        name: score.eventName,
        type: AssessmentType.MIDTERM,
      }),
    )
    expect(bulkUpsert.execute).toHaveBeenCalledWith({
      assessmentItemId: 'item-new',
      records: [{ enrollmentId: 'enr-1', score: 80 }],
    })
  })

  it('reuses the column of the same period, so a makeup joins the regular exam', async () => {
    const { useCase, items, bulkUpsert } = build({
      teachingAssignmentId: 'ta-1',
      items: [
        { id: 'item-1', name: score.eventName, type: AssessmentType.MIDTERM },
      ],
    })

    await useCase.execute({ ...score, examTitle: 'ASTS MTK (Susulan)' })

    expect(items.create).not.toHaveBeenCalled()
    expect(bulkUpsert.execute).toHaveBeenCalledWith(
      expect.objectContaining({ assessmentItemId: 'item-1' }),
    )
  })

  it('keeps the score out of the rapor when no teaching assignment exists', async () => {
    const { useCase, bulkUpsert } = build({ teachingAssignmentId: null })

    await expect(useCase.execute(score)).resolves.toBe(false)
    expect(bulkUpsert.execute).not.toHaveBeenCalled()
  })
})

describe('raporItemNameOf', () => {
  it('names a makeup without an event after its original exam', () => {
    expect(
      raporItemNameOf({
        eventName: null,
        examTitle: 'ASAS Fikih Tingkat 7 (Susulan)',
      }),
    ).toBe('ASAS Fikih Tingkat 7')
  })

  it('prefers the event name', () => {
    expect(
      raporItemNameOf({ eventName: 'ASAS', examTitle: 'Fikih (Susulan)' }),
    ).toBe('ASAS')
  })
})
