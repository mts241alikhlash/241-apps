export interface BulkStudentScoreRecordInput {
  enrollmentId: string
  score?: number | null
  adjustedScore?: number | null
  note?: string
}

export interface BulkUpsertStudentScoresInput {
  assessmentItemId: string
  records: BulkStudentScoreRecordInput[]
  adjustedById?: string
}
