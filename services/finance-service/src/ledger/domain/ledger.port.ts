import type {
  DocPrefix,
  JournalSourceType,
  JournalStatus,
} from '../../shared/domain/enums.js'

export interface LedgerTx {
  readonly $executeRaw: unknown
}

export interface PostJournalLineInput {
  accountId: string
  fundId?: string | null
  categoryId?: string | null
  debitCents: bigint
  creditCents: bigint
  memo?: string | null
}

export interface BalanceCheckOptions {
  cashAccountIds?: readonly string[]
  fundIds?: readonly string[]
}

export interface PostJournalInput {
  entryDate: Date
  description: string
  sourceType: JournalSourceType
  sourceId?: string | null
  sourceRef?: string | null
  createdBy: string
  entryNumber?: string
  docPrefix?: DocPrefix
  lines: readonly PostJournalLineInput[]
  checkBalances?: boolean | BalanceCheckOptions
  tx?: LedgerTx
}

export interface ReverseJournalInput {
  journalEntryId: string
  reversedBy: string
  reversalDate?: Date
  description?: string
  checkBalances?: boolean
  tx?: LedgerTx
}

export interface PostedJournalLine {
  id: string
  lineOrder: number
  accountId: string
  fundId: string | null
  categoryId: string | null
  debitCents: bigint
  creditCents: bigint
  memo: string | null
}

export interface PostedJournal {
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
  lines: PostedJournalLine[]
}

export interface BalancesSnapshot {
  cashAccountBalances: ReadonlyMap<string, bigint>
  fundCashBalances: ReadonlyMap<string, bigint>
}

export abstract class ILedgerPort {
  abstract withTransaction<T>(fn: (tx: LedgerTx) => Promise<T>): Promise<T>
  abstract postJournal(input: PostJournalInput): Promise<PostedJournal>
  abstract reverseJournal(input: ReverseJournalInput): Promise<PostedJournal>
  abstract assertOpenPeriod(tx: LedgerTx, date: Date): Promise<void>
  abstract getBalancesSnapshot(
    accounts: readonly string[],
    funds: readonly string[],
    tx?: LedgerTx,
  ): Promise<BalancesSnapshot>
  abstract nextDocumentNumber(
    tx: LedgerTx,
    prefix: DocPrefix,
    date: Date,
  ): Promise<string>
}
