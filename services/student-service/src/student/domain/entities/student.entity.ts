import type { AdmissionBiodata } from './student-biodata.js'
import { StudentStatusEnum } from '@mts241alikhlash/nest-core/domain'

export interface StudentEntity extends AdmissionBiodata {
  id: string
  userId: string
  nis: string
  nisn: string
  status: `${StudentStatusEnum}`
  gradeId?: string | null
  admittedAt?: Date | null
  admittedGradeId?: string | null
  deletedAt?: Date | null
}

export interface StudentWithDetails extends StudentEntity {
  user: {
    id: string
    identifier: string
    isActive: boolean
    profile?: {
      name?: string | null
      nik?: string | null
      gender?: string | null
      birthPlace?: string | null
      birthDate?: Date | string | null
      email?: string | null
      phone?: string | null
    } | null
  }
  grade?: {
    id: string
    name: string
    level: number
  } | null
  enrollments?: {
    classroom: {
      code: string
    }
  }[]
  parents?: { parentId: string; isPrimary: boolean; relation: string }[]
}

export interface StudentExportWithDetails extends Omit<
  StudentWithDetails,
  'user'
> {
  user: {
    id: string
    identifier: string
    isActive: boolean
    profile: {
      name: string
      nik: string
      gender: string
      birthPlace: string
      birthDate: Date | string
      email: string | null
      phone: string | null
    } | null
  }
}
