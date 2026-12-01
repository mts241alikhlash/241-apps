export interface BulkStudentScoreRecordInput {
  enrollmentId: string
  score?: number | null
  note?: string
}

export interface BulkUpsertStudentScoresInput {
  assessmentItemId: string
  records: BulkStudentScoreRecordInput[]
}
