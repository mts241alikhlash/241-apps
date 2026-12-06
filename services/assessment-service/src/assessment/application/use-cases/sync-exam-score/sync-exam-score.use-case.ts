import { Injectable, Logger } from '@nestjs/common'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IAssessmentItemRepository } from '../../../domain/repositories/assessment-item.repository.js'
import { BulkUpsertStudentScoresUseCase } from '../bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'

export interface PublishedExamScore {
  enrollmentId: string
  classroomId: string
  subjectId: string
  semesterId: string
  examTitle: string
  eventName: string | null
  examType: string | null
  score: number
}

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

    const name = raporItemNameOf(score)
    const type = raporItemTypeOf(score)
    const existing = (
      await this.items.findAllByTeachingAssignment(teachingAssignmentId)
    ).find(
      (item) =>
        item.name.trim().toLowerCase() === name.toLowerCase() &&
        String(item.type) === String(type),
    )
    const item =
      existing ??
      (await this.items.create({
        teachingAssignmentId,
        name,
        type,
        weight: 1,
        maxScore: ITEM_MAX_SCORE,
        material: null,
        kktp: null,
      }))

    await this.bulkUpsert.execute({
      assessmentItemId: item.id,
      records: [{ enrollmentId: score.enrollmentId, score: score.score }],
    })
    return true
  }
}
