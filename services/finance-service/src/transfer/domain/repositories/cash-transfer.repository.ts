import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { TransferStatus } from '../../../shared/domain/enums.js'
import type { CashTransferRecord } from '../entities/cash-transfer.entity.js'
import type { SortOrder, TransferSortKey } from './transfer-query.types.js'

export interface ListCashTransfersRepoFilter {
  page: number
  limit: number
  sortBy: TransferSortKey
  sortOrder: SortOrder
  fromDate?: Date
  toDate?: Date
  status?: TransferStatus
  cashAccountId?: string
  fundId?: string
}

export interface CreateCashTransferRepoInput {
  id: string
  documentNumber: string
  transferDate: Date
  fromCashAccountId: string
  toCashAccountId: string
  fundId: string
  amountCents: bigint
  description: string
  createdBy: string
  journalEntryId: string
}

export interface VoidCashTransferRepoInput {
  id: string
  voidReason: string
}

export abstract class ICashTransferRepository {
  abstract findPaginated(
    filter: ListCashTransfersRepoFilter,
  ): Promise<PaginatedResponse<CashTransferRecord>>

  abstract findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<CashTransferRecord | null>

  abstract create(
    input: CreateCashTransferRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransferRecord>

  abstract markVoided(
    input: VoidCashTransferRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransferRecord>
}
