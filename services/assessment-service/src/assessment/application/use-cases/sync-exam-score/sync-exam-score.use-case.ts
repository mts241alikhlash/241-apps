import { Injectable, Logger } from '@nestjs/common'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { AssessmentItemEntity } from '../../../domain/entities/assessment-item.entity.js'
import { IAssessmentItemRepository } from '../../../domain/repositories/assessment-item.repository.js'
import { BulkUpsertStudentScoresUseCase } from '../bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'

export interface PublishedExamScore {
  enrollmentId: string
  classroomId: string
  subjectId: string
  semesterId: string
  examTitle: string
  eventId: string | null
  eventName: string | null
  examType: string | null
  score: number
}

export type ExamPeriod = Pick<
  PublishedExamScore,
  'eventId' | 'eventName' | 'examTitle' | 'examType'
>

const ITEM_NAME_MAX_LENGTH = 100
const ITEM_MAX_SCORE = 100

const MAKEUP_SUFFIX = '(Susulan)'

const withoutMakeupSuffix = (title: string): string => {
  const trimmed = title.trim()
  return trimmed.endsWith(MAKEUP_SUFFIX)
    ? trimmed.slice(0, -MAKEUP_SUFFIX.length)
    : trimmed
}

export const raporItemNameOf = (
  score: Pick<PublishedExamScore, 'eventName' | 'examTitle'>,
): string =>
  (score.eventName ?? withoutMakeupSuffix(score.examTitle))
    .trim()
    .slice(0, ITEM_NAME_MAX_LENGTH)

export const raporItemTypeOf = (
  score: Pick<PublishedExamScore, 'examType'>,
): AssessmentType =>
  score.examType === 'MIDTERM' ? AssessmentType.MIDTERM : AssessmentType.FINAL

export function findExamItem<T extends AssessmentItemEntity>(
  items: T[],
  period: ExamPeriod,
): T | null {
  const type = String(raporItemTypeOf(period))
  const candidates = items.filter(
    (item) => String(item.type) === type && !item.isFinalOverride,
  )
  const linked = period.eventId
    ? candidates.find((item) => item.examEventId === period.eventId)
    : undefined
  if (linked) return linked
  const name = raporItemNameOf(period).toLowerCase()
  return (
    candidates.find(
      (item) => !item.examEventId && item.name.trim().toLowerCase() === name,
    ) ?? null
  )
}

export async function examItemFor(
  items: IAssessmentItemRepository,
  teachingAssignmentId: string,
  period: ExamPeriod,
): Promise<AssessmentItemEntity> {
  const existing = findExamItem(
    await items.findAllByTeachingAssignment(teachingAssignmentId),
    period,
  )
  if (existing && period.eventId && !existing.examEventId) {
    await items.update(existing.id, { examEventId: period.eventId })
  }
  return (
    existing ??
    (await items.create({
      teachingAssignmentId,
      name: raporItemNameOf(period),
      type: raporItemTypeOf(period),
      weight: 1,
      maxScore: ITEM_MAX_SCORE,
      material: null,
      kktp: null,
      examEventId: period.eventId,
    }))
  )
}

@Injectable()
export class SyncExamScoreUseCase {
  private readonly logger = new Logger(SyncExamScoreUseCase.name)

  constructor(
    private readonly academic: IAcademicLookupPort,
    private readonly items: IAssessmentItemRepository,
    private readonly bulkUpsert: BulkUpsertStudentScoresUseCase,
  ) {}

  async execute(score: PublishedExamScore): Promise<boolean> {
    const teachingAssignmentId = await this.academic.findTeachingAssignmentId(
      score.classroomId,
      score.subjectId,
      score.semesterId,
    )
    if (teachingAssignmentId === null) {
      this.logger.warn(
        `No teaching assignment for classroom ${score.classroomId}, subject ${score.subjectId}; exam score kept out of the rapor`,
      )
      return false
    }

    const item = await examItemFor(this.items, teachingAssignmentId, score)

    await this.bulkUpsert.execute({
      assessmentItemId: item.id,
      records: [{ enrollmentId: score.enrollmentId, score: score.score }],
    })
    return true
  }
}
