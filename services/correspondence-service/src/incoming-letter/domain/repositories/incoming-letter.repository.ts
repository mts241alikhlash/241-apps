import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import type { IncomingLetterUrgency } from '../../../shared/domain/enums.js'
import type {
  IncomingDispositionStatusFilter,
  IncomingLetterRecord,
  IncomingLetterSortField,
  IncomingSortOrder,
} from '../entities/incoming-letter.entity.js'

export interface FindIncomingLettersFilter {
  page: number
  limit: number
  year?: number
  urgency?: IncomingLetterUrgency
  dispositionStatus?: IncomingDispositionStatusFilter
  search?: string
  sortBy: IncomingLetterSortField
  sortOrder: IncomingSortOrder
}

export interface CreateIncomingLetterRepoInput {
  agendaYear: number
  originLetterNumber: string
  letterDate: Date
  receivedDate: Date
  senderName: string
  subject: string
  urgency: IncomingLetterUrgency
  summary: string | null
  createdById: string
  updatedById: string | null
}

export interface UpdateIncomingLetterRepoInput {
  originLetterNumber?: string
  letterDate?: Date
  receivedDate?: Date
  senderName?: string
  subject?: string
  urgency?: IncomingLetterUrgency
  summary?: string | null
  updatedById: string
}

export interface SetIncomingFileRepoInput {
  storageKey: string
  originalName: string
  mimeType: string
  sizeBytes: number
  updatedById: string
}

export interface SetIncomingFileResult {
  letter: IncomingLetterRecord
  previousStorageKey: string | null
}

export abstract class IIncomingLetterRepository {
  abstract findPage(
    query: FindIncomingLettersFilter,
  ): Promise<PaginatedResult<IncomingLetterRecord>>
  abstract findById(id: string): Promise<IncomingLetterRecord | null>
  abstract createWithAgendaNumber(
    input: CreateIncomingLetterRepoInput,
  ): Promise<IncomingLetterRecord>
  abstract update(
    id: string,
    input: UpdateIncomingLetterRepoInput,
  ): Promise<IncomingLetterRecord>
  abstract setFile(
    id: string,
    input: SetIncomingFileRepoInput,
  ): Promise<SetIncomingFileResult>
  abstract softDelete(id: string, actorId: string): Promise<void>
  abstract countByYear(year: number): Promise<number>
}
