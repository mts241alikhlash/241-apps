import { StudentStatusEnum } from '@mts241alikhlash/nest-core/domain'

export interface StudentRefRow {
  id: string
  userId: string
  nis: string
  gradeId: string | null
}

export interface StudentDirectoryRow {
  id: string
  userId: string
  nis: string
  nisn: string
  activeClassroomId: string | null
}

export interface StudentBiodataRow {
  id: string
  userId: string
  childOrder: number | null
  familyStatus: string | null
  previousSchoolName: string | null
  admittedAt: Date | null
  admittedGradeId: string | null
  parents: {
    relation: string
    isPrimary: boolean
    name: string
    occupationId: string
  }[]
}

export interface StudentPublicSummary {
  activeStudentCount: number
  graduatedStudentCount: number
}

export abstract class IStudentIdentityReadPort {
  abstract findStudentIdByUserId(userId: string): Promise<string | null>
  abstract listRefsByIds(ids: string[]): Promise<StudentRefRow[]>
  abstract listBiodataByIds(ids: string[]): Promise<StudentBiodataRow[]>
  abstract countPublicSummary(): Promise<StudentPublicSummary>
  abstract listDirectory(
    status?: StudentStatusEnum,
  ): Promise<StudentDirectoryRow[]>
}
