export interface StudentScoreRosterItem {
  enrollmentId: string
  nis: string
  nisn?: string
  gender?: string | null
  studentName: string
  scoreId: string | null
  score: number | null
  adjustedScore?: number | null
  hadAdjustment?: boolean
  preservesOriginalScore?: boolean
  note: string | null
}

export interface StudentScoreRosterAssessmentItem {
  id: string
  name: string
  type: string
  weight: number
  maxScore: number
}

export interface StudentScoreRosterResponse {
  assessmentItem: StudentScoreRosterAssessmentItem
  items: StudentScoreRosterItem[]
}

export interface BulkStudentScoreRecordPayload {
  enrollmentId: string
  score?: number
  adjustedScore?: number | null
  note?: string
}

export interface BulkUpsertStudentScorePayload {
  assessmentItemId: string
  records: BulkStudentScoreRecordPayload[]
}

export interface StudentScoreItem {
  id: string
  score: number
  assessmentItem?: {
    id: string
    name: string
    type: string
    weight: number
    teachingAssignment?: {
      id?: string
      subject?: {
        id?: string
        name?: string
        code?: string
      }
      employee?: {
        id?: string
        user?: {
          profile?: {
            name?: string | null
          } | null
        } | null
      } | null
    }
  }
}

export interface StudentNoteTarget {
  enrollmentId: string
  studentName: string
  nis: string
  note: string | null
}

export type SaveRosterResult =
  | { success: true }
  | { success: false; empty: true }
  | { success: false; error: string }
