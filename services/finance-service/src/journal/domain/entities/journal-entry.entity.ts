import type {
  JournalSourceType,
  JournalStatus,
} from '../../../shared/domain/enums.js'

export interface JournalLineRecord {
  id: string
  lineOrder: number
  accountId: string
  fundId: string | null
  categoryId: string | null
  debitCents: bigint
  creditCents: bigint
  memo: string | null
}

export interface JournalEntryRecord {
  id: string
  entryNumber: string
  entryDate: Date
  description: string
  sourceType: JournalSourceType
  sourceId: string | null
  sourceRef: string | null
  status: JournalStatus
  reversesEntryId: string | null
  reversedByEntryId: string | null
  createdBy: string
  createdAt: Date
  lines: JournalLineRecord[]
}
