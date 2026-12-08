import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type {
  CashierDepositStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../../shared/domain/enums.js'
import type {
  PaymentProofFileRecord,
  StudentPaymentRecord,
} from '../entities/payment.entity.js'

export const PAYMENT_SORT_KEYS = [
  'paymentDate',
  'receiptNumber',
  'totalAmount',
  'createdAt',
] as const
export type PaymentSortKey = (typeof PAYMENT_SORT_KEYS)[number]

export const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

export interface ListPaymentsRepoFilter {
  page: number
  limit: number
  sortBy: PaymentSortKey
  sortOrder: SortOrder
  payerUserId?: string
  fromDate?: Date
  toDate?: Date
  cashAccountId?: string
  status?: PaymentStatus
}

export interface CreatePaymentAllocationRepoInput {
  id: string
  billId: string
  billItemId: string
  amountCents: bigint
}

export interface CreatePaymentRepoInput {
  id: string
  receiptNumber: string
  paymentDate: Date
  payerUserId: string
  cashAccountId: string
  paymentMethod: PaymentMethod
  totalAmountCents: bigint
  proofFileId?: string | null
  note: string | null
  receivedBy: string
  journalEntryId: string
  allocations: readonly CreatePaymentAllocationRepoInput[]
}

export interface VoidPaymentRepoInput {
  id: string
  voidReason: string
}

export interface AttachPaymentProofRepoInput {
  paymentId: string
  proofFile: Omit<PaymentProofFileRecord, 'createdAt'>
}

export interface AttachPaymentProofResult {
  payment: StudentPaymentRecord
  replacedStorageKey: string | null
}

export interface ActivePaymentDepositRef {
  depositNumber: string
  status: CashierDepositStatus
}

export abstract class IPaymentRepository {
  abstract findPaginated(
    filter: ListPaymentsRepoFilter,
  ): Promise<PaginatedResponse<StudentPaymentRecord>>

  abstract findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<StudentPaymentRecord | null>

  abstract findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<StudentPaymentRecord | null>

  abstract create(
    input: CreatePaymentRepoInput,
    tx: LedgerTx,
  ): Promise<StudentPaymentRecord>

  abstract markVoided(
    input: VoidPaymentRepoInput,
    tx: LedgerTx,
  ): Promise<StudentPaymentRecord>

  abstract attachProofFile(
    input: AttachPaymentProofRepoInput,
    tx: LedgerTx,
  ): Promise<AttachPaymentProofResult>

  abstract findActiveDepositForPayment(
    paymentId: string,
    tx: LedgerTx,
  ): Promise<ActivePaymentDepositRef | null>
}
