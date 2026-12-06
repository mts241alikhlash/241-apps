import { AssessmentType } from '@mts241alikhlash/nest-core/domain'

export interface SubmittedScoreRow {
  enrollmentId: string
  assessmentItemId: string
  score: number | null
  originalScore: number | null
  adjusted: boolean
  note: string | null
  item: {
    name: string
    type: AssessmentType
    weight: number
    maxScore: number
    isFinalOverride: boolean
    material: string | null
  }
}

export interface ScoreSubmission {
  id: string
  teachingAssignmentId: string
  submittedById: string | null
  submittedAt: Date
  weights: { type: AssessmentType; weight: number }[]
  rows: SubmittedScoreRow[]
}

export abstract class IScoreSubmissionRepository {
  abstract create(
    input: Omit<ScoreSubmission, 'id' | 'submittedAt'>,
  ): Promise<ScoreSubmission>
  abstract teachingAssignmentsFor(enrollmentId: string): Promise<string[]>
  abstract latestFor(
    teachingAssignmentIds: string[],
  ): Promise<Map<string, ScoreSubmission>>
}
