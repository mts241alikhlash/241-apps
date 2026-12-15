import type { AcademicYear } from '@/features/lookup/academic-year'
import type { Semester } from '@/features/lookup/semester'

export interface Grade {
  id: string
  level: number
  name: string
  isActive: boolean
}

export type ClassroomLevel = Grade

export interface ClassroomSupervisorProfile {
  name?: string | null
}

export interface ClassroomSupervisorUser {
  identifier?: string | null
  profile?: ClassroomSupervisorProfile | null
}

export interface ClassroomSupervisor {
  id: string
  nip?: string | null
  user?: ClassroomSupervisorUser | null
}

export interface Classroom {
  id: string
  academicYearId: string
  gradeId: string
  classroomLevelId?: string
  code: string
  name: string | null
  displayName: string
  capacity: number
  isActive: boolean
  deletedAt?: string | null
  academicYear?: AcademicYear
  grade?: Grade
  classroomLevel?: Grade
  classroomSupervisors?: {
    semesterId?: string
    employee?: ClassroomSupervisor | null
  }[]
  supervisor?: ClassroomSupervisor
  supervisorAssignment?: ClassroomSupervisorAssignment
}

export interface ClassroomSupervisorAssignment {
  id: string
  classroomId: string
  employeeId: string
  semesterId: string
  employee?: EmployeeOption
  semester?: Semester
}

export interface EmployeeOption {
  id: string
  nip?: string | null
  user?: ClassroomSupervisorUser | null
}

export interface ClassroomColumnActions {
  onManageSupervisor?: (classroom: Classroom) => void
  onDelete?: (
    classroom: Classroom,
    callbacks: { closeAlert: () => void; setLoading: (s: boolean) => void },
  ) => Promise<void>
  showActions?: boolean
  canUpdate?: boolean
  canDelete?: boolean
}
