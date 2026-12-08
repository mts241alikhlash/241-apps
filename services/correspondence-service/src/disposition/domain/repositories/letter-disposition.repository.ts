import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import type { DispositionStatus } from '../../../shared/domain/enums.js'
import type {
  LetterDispositionRecord,
  LetterDispositionWithLetterRecord,
} from '../entities/letter-disposition.entity.js'

export interface FindMyDispositionsFilter {
  page: number
  limit: number
  status?: DispositionStatus
  search?: string
}

export interface CreateDispositionRepoInput {
  incomingLetterId: string
  assigneeUserId: string
  assigneeNameSnapshot: string
  assigneePositionSnapshot: string | null
  instruction: string
  dueDate: Date | null
  assignedById: string
  updatedById: string | null
}

export interface UpdateDispositionRepoInput {
  instruction?: string
  dueDate?: Date | null
  status?: DispositionStatus
  completionNote?: string | null
  completedAt?: Date | null
  updatedById: string
}

export abstract class ILetterDispositionRepository {
  abstract findById(
    id: string,
  ): Promise<LetterDispositionWithLetterRecord | null>
  abstract findPageByAssignee(
    userId: string,
    query: FindMyDispositionsFilter,
  ): Promise<PaginatedResult<LetterDispositionWithLetterRecord>>
  abstract create(
    input: CreateDispositionRepoInput,
  ): Promise<LetterDispositionRecord>
  abstract update(
    id: string,
    input: UpdateDispositionRepoInput,
  ): Promise<LetterDispositionRecord>
  abstract softDelete(id: string, actorId: string): Promise<void>
  abstract countPendingByYear(year: number): Promise<number>
}
