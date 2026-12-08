import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type {
  CashierDepositSourceType,
  CashierDepositStatus,
} from '../../../shared/domain/enums.js'
import type {
  CashierDepositRecord,
  CashierDepositSourceRef,
  DepositCandidateSourceRecord,
  UnremittedCashReceiptRecord,
} from '../entities/cashier-deposit.entity.js'

export interface ListUnremittedReceiptsRepoFilter {
  sourceType?: CashierDepositSourceType
  receivedBy?: string
  cashAccountId?: string
  fromDate?: Date
  toDate?: Date
  search?: string
  savingsSearchUserIds?: readonly string[]
}

export interface ListCashierDepositsRepoFilter {
  page: number
  limit: number
  status?: CashierDepositStatus
  submittedBy?: string
  fromDate?: Date
  toDate?: Date
  search?: string
}

export interface CashierDepositItemRepoInput {
  id: string
  sourceType: CashierDepositSourceType
  sourceId: string
  amountCents: bigint
}

export interface CreateCashierDepositRepoInput {
  id: string
  depositNumber: string
  depositDate: Date
  submittedBy: string
  totalAmountCents: bigint
  note: string | null
  items: readonly CashierDepositItemRepoInput[]
}

export interface UpdateCashierDepositRepoInput {
  id: string
  depositDate: Date
  totalAmountCents: bigint
  note: string | null
  items: readonly CashierDepositItemRepoInput[]
}

export interface SubmitCashierDepositRepoInput {
  id: string
  submittedBy: string
  submittedAt: Date
}

export interface ReceiveCashierDepositRepoInput {
  id: string
  receivedBy: string
  receivedAt: Date
}

export interface RejectCashierDepositRepoInput {
  id: string
  receivedBy: string
  receivedAt: Date
  rejectionReason: string
}

export abstract class ICashierDepositRepository {
  abstract findUnremittedCashReceipts(
    filter: ListUnremittedReceiptsRepoFilter,
  ): Promise<UnremittedCashReceiptRecord[]>

  abstract findPaginated(
    filter: ListCashierDepositsRepoFilter,
  ): Promise<PaginatedResponse<CashierDepositRecord>>

  abstract findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<CashierDepositRecord | null>

  abstract findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord | null>

  abstract lockCandidateSources(
    items: readonly CashierDepositSourceRef[],
    tx: LedgerTx,
  ): Promise<DepositCandidateSourceRecord[]>

  abstract createDraft(
    input: CreateCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord>

  abstract updateDraft(
    input: UpdateCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord>

  abstract markSubmitted(
    input: SubmitCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord>

  abstract markReceived(
    input: ReceiveCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord>

  abstract markRejected(
    input: RejectCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord>
}
