import { PersonRef, SubjectRef } from '../../../shared/domain/entities/index.js'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'

export interface AssessmentItemEntity {
  id: string
  teachingAssignmentId: string
  name: string
  type: `${AssessmentType}`
  weight: number
  maxScore: number
  material: string | null
  kktp: number | null
  assessmentDate?: Date | null
  isFinalOverride?: boolean
  examEventId?: string | null
  deletedAt: Date | null
}

export interface AssessmentClassroomRef {
  id: string
  code: string
  name: string | null
  gradeId: string
  academicYearId: string
}

export interface AssessmentTeachingAssignmentRef {
  id: string
  employeeId: string
  classroomId: string
  subjectId: string
  semesterId: string
  passingScore: number | null
  subject?: SubjectRef
  classroom?: AssessmentClassroomRef
  employee?: PersonRef
}

export interface AssessmentItemWithDetails extends AssessmentItemEntity {
  teachingAssignment?: AssessmentTeachingAssignmentRef
  gradedCount?: number
  studentCount?: number
  _count?: {
    studentScores?: number
  }
}
