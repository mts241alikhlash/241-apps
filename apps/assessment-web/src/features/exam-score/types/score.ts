export interface ExamScore {
  id: string
  examSessionId: string
  studentId: string
  studentName: string | null
  studentNis: string | null
  studentGender: string | null
  subjectId: string
  gradeId: string
  classroomId: string
  classroomName: string | null
  semesterId: string
  examTitle: string
  eventId: string | null
  eventName: string | null
  examType: string | null
  rawScore: number
  maxScore: number
  score: number
  gradedAt: string
  absent?: boolean
}

export interface ExamScoreQuery {
  page?: number
  limit?: number
  semesterId?: string
  gradeId?: string
  classroomId?: string
  subjectId?: string
}
