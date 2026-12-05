import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { TransferStatus } from '../../../shared/domain/enums.js'
import type { FundTransferRecord } from '../entities/fund-transfer.entity.js'
import type { SortOrder, TransferSortKey } from './transfer-query.types.js'

export interface ListFundTransfersRepoFilter {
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

export interface CreateFundTransferRepoInput {
  id: string
  documentNumber: string
  transferDate: Date
  cashAccountId: string
  fromFundId: string
  toFundId: string
  amountCents: bigint
  description: string
  createdBy: string
  journalEntryId: string
}

export interface VoidFundTransferRepoInput {
  id: string
  voidReason: string
}

export abstract class IFundTransferRepository {
  abstract findPaginated(
    filter: ListFundTransfersRepoFilter,
  ): Promise<PaginatedResponse<FundTransferRecord>>

  abstract findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<FundTransferRecord | null>

  abstract create(
    input: CreateFundTransferRepoInput,
    tx: LedgerTx,
  ): Promise<FundTransferRecord>

  abstract markVoided(
    input: VoidFundTransferRepoInput,
    tx: LedgerTx,
  ): Promise<FundTransferRecord>
}
