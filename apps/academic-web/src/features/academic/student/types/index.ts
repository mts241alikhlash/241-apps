import type { AddressSavePayload } from '@mts241alikhlash/platform/address'
import type { IncomeRange } from '@/features/academic/parent'

export interface GradeOption {
  id: string
  level: number
  name: string
  isActive: boolean
}

export type ClassroomLevelOption = GradeOption

export interface StudentProfile {
  id: string
  name: string
  nik: string | null
  gender: string
  birthPlace: string
  birthDate: string
  email: string | null
  phone: string | null
}

export interface StudentUser {
  id: string
  identifier: string
  password?: string
  roles: string[]
  isActive: boolean
  profile: StudentProfile
}

export interface StudentClassroom {
  id: string
  code: string
  name: string
  gradeId: string
  capacity: number
  isActive: boolean
}

export type FamilyStatus = 'BIOLOGICAL' | 'STEP' | 'ADOPTED'

export interface StudentBiodata {
  childOrder?: number | null
  siblingCount?: number | null
  familyStatus?: FamilyStatus | null
  previousSchoolName?: string | null
  previousSchoolNpsn?: string | null
  previousSchoolAddress?: string | null
  admittedAt?: string | null
  admittedGradeId?: string | null
}

export interface Student extends StudentBiodata {
  id: string
  nis: string
  nisn: string
  status: string
  gradeId: string | null
  classroomLevelId?: string | null
  user: StudentUser
  enrollments?: StudentEnrollmentRef[]
}

export interface StudentEnrollmentRef {
  id: string
  studentId: string
  classroomId: string
  semesterId: string
  status: string
  enrolledAt: string
  classroom?: StudentClassroom | null
}

export interface StudentQueryParams {
  page?: number
  limit?: number
  search?: string
  semesterId?: string
  classroomId?: string
  status?: string
  isActive?: boolean
  sortBy?: StudentSortBy
  sortOrder?: 'asc' | 'desc'
}

export type StudentSortBy =
  | 'nis'
  | 'nisn'
  | 'name'
  | 'identifier'
  | 'gender'
  | 'grade'
  | 'classroom'
  | 'status'

export interface StudentSavePayload {
  identifier?: string
  password?: string
  name: string
  nik: string
  gender: string
  birthPlace: string
  birthDate: string
  email?: string
  phone?: string
  gradeId?: string
  classroomId?: string
  nis?: string
  nisn?: string
}

export interface StudentUpdatePayload extends StudentBiodata {
  gradeId?: string
  classroomId?: string
  nis?: string
  nisn?: string
}

export interface StudentCreateResult {
  id: string
  userId: string
  nis: string
  nisn: string
  status: string
  gradeId?: string
}

export interface StudentParentInput {
  relation: string
  name: string
  nik: string
  birthPlace: string
  birthDate: string
  email?: string
  phone?: string
  occupationId: string
  income?: IncomeRange
  isPrimary?: boolean
}

export interface CreateStudentWithRelationsInput extends StudentSavePayload {
  address?: AddressSavePayload | null
  parents?: StudentParentInput[]
}

export interface StudentExportParams {
  search?: string
  classroomId?: string
  isActive?: boolean
}

export interface StudentAccountUpdatePayload {
  isActive: boolean
}

export interface StudentAccountEditData {
  user?: {
    isActive?: boolean
    profile?: { name?: string }
  }
}

export interface BulkImportStudentRow {
  identifier: string
  password: string
  name: string
  nik: string
  gender: string
  birthPlace: string
  birthDate: string
  email?: string
  phone?: string
  grade?: number
  classroomCode?: string
  nis: string
  nisn: string
}

export interface BulkImportRowResult {
  row: number
  status: 'SUCCESS' | 'FAILED' | 'CONFLICT'
  identifier?: string
  error?: string
  existingId?: string
  data?: BulkImportStudentRow
}

export interface BulkImportResult {
  total: number
  success: number
  failed: number
  conflict: number
  results: BulkImportRowResult[]
}

export interface ResolveBulkImportConflict {
  existingId?: string
  action: 'update' | 'skip'
  data: BulkImportStudentRow
}

export interface ResolveBulkImportError {
  index: number
  existingId: string
  error: string
}

export interface ResolveBulkImportResult {
  total: number
  updated: number
  skipped: number
  failed: number
  errors: ResolveBulkImportError[]
}

export interface StudentColumnActions {
  onView?: (student: Student) => void
  onEdit?: (student: Student) => void
  onViewDetail?: (student: Student) => void
  onDelete?: (
    student: Student,
    callbacks: { closeAlert: () => void; setLoading: (s: boolean) => void },
  ) => Promise<void>
  onToggleActive?: (student: Student, isActive: boolean) => Promise<void>
  showActions?: boolean
  canUpdate?: boolean
  canDelete?: boolean
}
