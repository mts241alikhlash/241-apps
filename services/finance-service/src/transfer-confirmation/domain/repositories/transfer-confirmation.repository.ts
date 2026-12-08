import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { TransferConfirmationStatus } from '../../../shared/domain/enums.js'
import type {
  TransferConfirmationProofFileRecord,
  TransferConfirmationRecord,
} from '../entities/transfer-confirmation.entity.js'

export interface ListTransferConfirmationsRepoFilter {
  page: number
  limit: number
  payerUserId?: string
  status?: TransferConfirmationStatus
  targetCashAccountId?: string
  fromDate?: Date
  toDate?: Date
  search?: string
}

export interface CreateTransferConfirmationItemRepoInput {
  id: string
  billId: string
  billItemId: string
  amountCents: bigint
}

export interface CreateTransferConfirmationRepoInput {
  id: string
  confirmationNumber: string
  payerUserId: string
  targetCashAccountId: string
  transferDate: Date
  amountCents: bigint
  note: string | null
  proofFile: Omit<TransferConfirmationProofFileRecord, 'createdAt'>
  items: readonly CreateTransferConfirmationItemRepoInput[]
}

export interface ApproveTransferConfirmationRepoInput {
  id: string
  studentPaymentId: string
  reviewedBy: string
  reviewedAt: Date
}

export interface RejectTransferConfirmationRepoInput {
  id: string
  rejectionReason: string
  reviewedBy: string
  reviewedAt: Date
}

export abstract class ITransferConfirmationRepository {
  abstract findPaginated(
    filter: ListTransferConfirmationsRepoFilter,
  ): Promise<PaginatedResponse<TransferConfirmationRecord>>

  abstract findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<TransferConfirmationRecord | null>

  abstract findByIdForPayer(
    id: string,
    payerUserId: string,
  ): Promise<TransferConfirmationRecord | null>

  abstract findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord | null>

  abstract createWithProofAndItems(
    input: CreateTransferConfirmationRepoInput,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord>

  abstract markApproved(
    input: ApproveTransferConfirmationRepoInput,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord>

  abstract markRejected(
    input: RejectTransferConfirmationRepoInput,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord>
}
