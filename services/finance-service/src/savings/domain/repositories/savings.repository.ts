import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { CashierDepositStatus } from '../../../shared/domain/enums.js'
import type {
  SavingsTxStatus,
  SavingsTxType,
} from '../../../shared/domain/enums.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../entities/savings.entity.js'

export const SAVINGS_ACCOUNT_SORT_KEYS = [
  'currentBalance',
  'updatedAt',
  'createdAt',
] as const
export type SavingsAccountSortKey = (typeof SAVINGS_ACCOUNT_SORT_KEYS)[number]

export const SAVINGS_TX_SORT_KEYS = [
  'transactionDate',
  'slipNumber',
  'amount',
  'createdAt',
] as const
export type SavingsTxSortKey = (typeof SAVINGS_TX_SORT_KEYS)[number]

export const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

export interface ListSavingsAccountsRepoFilter {
  page: number
  limit: number
  sortBy: SavingsAccountSortKey
  sortOrder: SortOrder
  userIds?: readonly string[]
  isActive?: boolean
}

export interface SavingsAccountsListMeta extends PaginationMeta {
  totalSavingsLiabilityCents: bigint
}

export interface SavingsAccountsPageResult {
  data: StudentSavingsAccountRecord[]
  meta: SavingsAccountsListMeta
}

export interface ListSavingsTransactionsRepoFilter {
  savingsAccountId: string
  page: number
  limit: number
  sortBy: SavingsTxSortKey
  sortOrder: SortOrder
  type?: SavingsTxType
  status?: SavingsTxStatus
  fromDate?: Date
  toDate?: Date
}

export interface CreateSavingsTransactionRepoInput {
  id: string
  slipNumber: string
  savingsAccountId: string
  transactionDate: Date
  type: SavingsTxType
  cashAccountId: string
  amountCents: bigint
  balanceAfterCents: bigint
  note: string | null
  processedBy: string
  journalEntryId: string
}

export interface VoidSavingsTransactionRepoInput {
  id: string
  savingsAccountId: string
  voidReason: string
}

export interface ActiveSavingsDepositRef {
  depositNumber: string
  status: CashierDepositStatus
}

export abstract class ISavingsRepository {
  abstract findPaginatedAccounts(
    filter: ListSavingsAccountsRepoFilter,
  ): Promise<SavingsAccountsPageResult>

  abstract sumTotalLiability(): Promise<bigint>

  abstract findAccountByUserId(
    userId: string,
    tx?: LedgerTx,
  ): Promise<StudentSavingsAccountRecord | null>

  abstract findOrCreateAccountForUpdate(
    userId: string,
    tx: LedgerTx,
  ): Promise<StudentSavingsAccountRecord>

  abstract findAccountByUserIdForUpdate(
    userId: string,
    tx: LedgerTx,
  ): Promise<StudentSavingsAccountRecord | null>

  abstract findAccountByTransactionIdForUpdate(
    transactionId: string,
    tx: LedgerTx,
  ): Promise<StudentSavingsAccountRecord | null>

  abstract findTransactionById(
    id: string,
    tx?: LedgerTx,
  ): Promise<StudentSavingsTransactionRecord | null>

  abstract findPaginatedTransactions(
    filter: ListSavingsTransactionsRepoFilter,
  ): Promise<PaginatedResponse<StudentSavingsTransactionRecord>>

  abstract recordTransactionAndRecalculate(
    input: CreateSavingsTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<StudentSavingsTransactionRecord>

  abstract markVoidedAndRecalculate(
    input: VoidSavingsTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<StudentSavingsTransactionRecord>

  abstract findActiveDepositForSavingsTransaction(
    savingsTransactionId: string,
    tx: LedgerTx,
  ): Promise<ActiveSavingsDepositRef | null>
}
