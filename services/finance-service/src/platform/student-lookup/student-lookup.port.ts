export const STUDENT_STATUS_FILTERS = [
  'ACTIVE',
  'TRANSFERRED',
  'DROPPED',
  'GRADUATED',
] as const
export type StudentStatusFilter = (typeof STUDENT_STATUS_FILTERS)[number]

export interface StudentSearchQuery {
  search?: string
  status?: StudentStatusFilter
  gradeId?: string
  classroomId?: string
  limit?: number
}

export interface StudentLookupRef {
  id: string
  userId: string
  nis: string
  nisn: string
  status: StudentStatusFilter
  gradeId: string | null
  gradeName: string | null
  fullName: string | null
}

export interface StudentRef {
  id: string
  userId: string
  nis: string
  fullName: string | null
}

export interface EnrollmentSearchQuery {
  studentId?: string
  classroomId?: string
  semesterId?: string
  limit?: number
}

export interface StudentEnrollmentRef {
  id: string
  studentId: string
  classroomId: string
  semesterId: string
  status: string | null
  studentUserId: string | null
  studentNis: string | null
  studentNisn: string | null
  studentName: string | null
}

export abstract class IStudentLookupPort {
  abstract searchStudents(
    query?: StudentSearchQuery,
  ): Promise<StudentLookupRef[]>
  abstract findStudentIdByUserId(userId: string): Promise<string | null>
  abstract listByIds(ids: readonly string[]): Promise<StudentRef[]>
  abstract searchEnrollments(
    query: EnrollmentSearchQuery,
  ): Promise<StudentEnrollmentRef[]>
}
