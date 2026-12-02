export const ASSESSMENT_TYPES = [
  'DAILY',
  'ASSIGNMENT',
  'PRACTICAL',
  'MIDTERM',
  'FINAL',
] as const

export type AssessmentType = (typeof ASSESSMENT_TYPES)[number]

export interface AssessmentItem {
  id: string
  teachingAssignmentId: string
  name: string
  type: AssessmentType
  weight: number
  maxScore: number
  material?: string | null
  kktp?: number | null
  assessmentDate?: string | null
  gradedCount?: number
  studentCount?: number
  _count?: {
    studentScores?: number
  }
  teachingAssignment?: {
    id: string
    subject?: {
      id: string
      code: string | null
      name: string
    }
    classroom?: {
      id: string
      code: string
      name: string | null
    }
  }
  createdAt: string
  updatedAt: string
}
