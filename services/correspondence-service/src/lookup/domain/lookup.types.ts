import type { SchoolProfileReadModel } from '../../platform/school-profile/school-profile.port.js'

export const DEFAULT_LOOKUP_LIMIT = 50

export interface LookupContextResult {
  activeAcademicYearName: string | null
  schoolProfile: SchoolProfileReadModel | null
  degraded: boolean
}

export interface SearchLookupInput {
  search?: string
  limit?: number
}

export interface StudentLookupItem {
  id: string
  userId: string
  name: string
  nis: string
  nisn: string
  gender: string | null
  birthPlace: string | null
  birthDate: string | null
  classroomName: string | null
}

export interface StudentLookupResult {
  items: StudentLookupItem[]
  degraded: boolean
}

export interface EmployeeLookupItem {
  id: string
  userId: string
  name: string
  nip: string | null
  positions: string[]
}

export interface EmployeeLookupResult {
  items: EmployeeLookupItem[]
  degraded: boolean
}
