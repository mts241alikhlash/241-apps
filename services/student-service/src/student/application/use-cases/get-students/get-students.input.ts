import { PaginationQueryInput } from '@mts241alikhlash/nest-core/domain'
import { StudentStatusEnum } from '@mts241alikhlash/nest-core/domain'
import type {
  StudentSortKey,
  StudentSortOrder,
} from '../../../domain/entities/student-sort.js'

export interface StudentQueryInput extends PaginationQueryInput {
  search?: string
  semesterId?: string
  classroomId?: string
  status?: StudentStatusEnum
  isActive?: boolean
  sortBy?: StudentSortKey
  sortOrder?: StudentSortOrder
}
