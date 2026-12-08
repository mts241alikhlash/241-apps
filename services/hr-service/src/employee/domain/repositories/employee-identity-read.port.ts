export const POSITION_CATEGORY_CODE = {
  LEADERSHIP: 'LEADERSHIP',
  EDUCATOR: 'EDUCATOR',
  EDUCATION_STAFF: 'EDUCATION_STAFF',
} as const

export const PRINCIPAL_POSITION_KEYWORD = 'kepala madrasah'

export interface EmployeeRefRow {
  id: string
  userId: string
  nip: string | null
}

export interface EmployeeDirectoryRow {
  id: string
  userId: string
  nip: string | null
  positions: string[]
}

export interface PublicSummaryPositionRow {
  employeeId: string
  userId: string
  positionName: string
  categoryCode: string
  isPrimary?: boolean
  deletedAt?: Date | null
  employeeDeletedAt?: Date | null
  positionDeletedAt?: Date | null
  positionIsActive?: boolean
  categoryDeletedAt?: Date | null
}

export interface EmployeePublicSummarySource {
  totalEmployees: number
  positions: PublicSummaryPositionRow[]
}

export interface EmployeePublicLeadership {
  userId: string
  positionName: string
}

export interface EmployeePublicSummary {
  totalEmployees: number
  teacherCount: number
  staffCount: number
  leadership: EmployeePublicLeadership[]
}

export abstract class IEmployeeIdentityReadPort {
  abstract listRefsByIds(ids: string[]): Promise<EmployeeRefRow[]>

  abstract findEmployeeIdByUserId(userId: string): Promise<string | null>

  abstract findNumbersByUserId(
    userId: string,
  ): Promise<{ nip: string | null; nuptk: string | null }>

  abstract employeeExists(id: string): Promise<boolean>

  abstract listRosterUserIds(): Promise<string[]>

  abstract listDirectory(): Promise<EmployeeDirectoryRow[]>

  abstract getPublicSummarySource(): Promise<EmployeePublicSummarySource>
}
