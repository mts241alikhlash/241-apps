import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type {
  JournalSourceType,
  JournalStatus,
} from '../../../shared/domain/enums.js'
import type { JournalEntryRecord } from '../entities/journal-entry.entity.js'

export const JOURNAL_SORT_KEYS = [
  'entryDate',
  'entryNumber',
  'createdAt',
] as const
export type JournalSortKey = (typeof JOURNAL_SORT_KEYS)[number]

export const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

export interface ListJournalsRepoFilter {
  page: number
  limit: number
  sortBy: JournalSortKey
  sortOrder: SortOrder
  fromDate?: Date
  toDate?: Date
  sourceType?: JournalSourceType
  status?: JournalStatus
  fundId?: string
  accountId?: string
}

export abstract class IJournalRepository {
  abstract findPaginated(
    filter: ListJournalsRepoFilter,
  ): Promise<PaginatedResponse<JournalEntryRecord>>
  abstract findById(id: string): Promise<JournalEntryRecord | null>
}
