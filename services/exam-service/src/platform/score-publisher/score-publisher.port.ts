export interface ExamScorePayload {
  examSessionId: string
  enrollmentId: string
  studentId: string
  studentName: string | null
  studentNis: string | null
  subjectId: string
  gradeId: string
  classroomId: string
  semesterId: string
  examTitle: string
  eventId: string | null
  eventName: string | null
  examType: string
  rawScore: number
  maxScore: number
  score: number
  gradedAt: string
}

export type PublishOutcome =
  | { result: 'SENT' }
  | { result: 'RETRY'; reason: string }
  | { result: 'REJECTED'; reason: string }

export abstract class IScorePublisherPort {
  abstract publish(payload: ExamScorePayload): Promise<PublishOutcome>
}
