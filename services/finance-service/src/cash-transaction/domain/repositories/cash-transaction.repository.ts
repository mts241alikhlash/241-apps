import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type {
  CashierDepositStatus,
  CashTransactionStatus,
  CategoryDirection,
} from '../../../shared/domain/enums.js'
import type {
  CashTransactionRecord,
  FinanceProofFileRecord,
} from '../entities/cash-transaction.entity.js'

export const CASH_TRANSACTION_SORT_KEYS = [
  'transactionDate',
  'documentNumber',
  'amount',
  'createdAt',
] as const
export type CashTransactionSortKey = (typeof CASH_TRANSACTION_SORT_KEYS)[number]

export const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

export interface ListCashTransactionsRepoFilter {
  page: number
  limit: number
  sortBy: CashTransactionSortKey
  sortOrder: SortOrder
  fromDate?: Date
  toDate?: Date
  direction?: CategoryDirection
  status?: CashTransactionStatus
  cashAccountId?: string
  fundId?: string
  categoryId?: string
  search?: string
}

export interface CreateCashTransactionRepoInput {
  id: string
  documentNumber: string
  direction: CategoryDirection
  transactionDate: Date
  cashAccountId: string
  fundId: string
  categoryId: string
  amountCents: bigint
  description: string
  counterparty: string | null
  status: CashTransactionStatus
  budgetWarningConfirmed: boolean
  createdBy: string
  submittedAt: Date | null
  approvedBy: string | null
  approvedAt: Date | null
  journalEntryId: string | null
}

export interface UpdateCashTransactionRepoInput {
  transactionDate: Date
  cashAccountId: string
  fundId: string
  categoryId: string
  amountCents: bigint
  description: string
  counterparty: string | null
  status: CashTransactionStatus
  rejectionReason: string | null
}

export interface SubmitCashTransactionRepoInput {
  id: string
  submittedAt: Date
}

export interface ApproveCashTransactionRepoInput {
  id: string
  approvedBy: string
  approvedAt: Date
  journalEntryId: string
  budgetWarningConfirmed: boolean
}

export interface RejectCashTransactionRepoInput {
  id: string
  rejectionReason: string
}

export interface VoidCashTransactionRepoInput {
  id: string
  voidReason: string
}

export interface AttachProofFileRepoInput {
  transactionId: string
  proofFile: Omit<FinanceProofFileRecord, 'createdAt'>
}

export interface AttachProofFileResult {
  transaction: CashTransactionRecord
  replacedStorageKey: string | null
}

export interface ActiveCashTransactionDepositRef {
  depositNumber: string
  status: CashierDepositStatus
}

export abstract class ICashTransactionRepository {
  abstract findPaginated(
    filter: ListCashTransactionsRepoFilter,
  ): Promise<PaginatedResponse<CashTransactionRecord>>

  abstract findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<CashTransactionRecord | null>

  abstract findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord | null>

  abstract create(
    input: CreateCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord>

  abstract update(
    id: string,
    input: UpdateCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord>

  abstract submit(
    input: SubmitCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord>

  abstract approve(
    input: ApproveCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord>

  abstract reject(
    input: RejectCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord>

  abstract void(
    input: VoidCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord>

  abstract attachProofFile(
    input: AttachProofFileRepoInput,
    tx: LedgerTx,
  ): Promise<AttachProofFileResult>

  abstract findActiveDepositForCashTransaction(
    cashTransactionId: string,
    tx: LedgerTx,
  ): Promise<ActiveCashTransactionDepositRef | null>
}
