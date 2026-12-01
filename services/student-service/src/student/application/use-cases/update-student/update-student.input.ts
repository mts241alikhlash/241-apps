import type { AdmissionBiodata } from '../../../domain/entities/student-biodata.js'
import { StudentStatusEnum } from '@mts241alikhlash/nest-core/domain'

export interface UpdateStudentInput extends AdmissionBiodata {
  admittedAt?: string | null
  admittedGradeId?: string | null
  nis?: string
  nisn?: string
  gradeId?: string
  status?: StudentStatusEnum
}
