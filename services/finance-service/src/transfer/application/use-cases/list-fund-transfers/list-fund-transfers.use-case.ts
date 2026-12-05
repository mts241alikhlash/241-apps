import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { TransferStatus } from '../../../../shared/domain/enums.js'
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'
import { IFundTransferRepository } from '../../../domain/repositories/fund-transfer.repository.js'
import type {
  SortOrder,
  TransferSortKey,
} from '../../../domain/repositories/transfer-query.types.js'

export interface ListFundTransfersInput {
  page?: number
  limit?: number
  sortBy?: TransferSortKey
  sortOrder?: SortOrder
  fromDate?: Date
  toDate?: Date
  status?: TransferStatus
  cashAccountId?: string
  fundId?: string
}

@Injectable()
export class ListFundTransfersUseCase {
  constructor(private readonly fundTransfers: IFundTransferRepository) {}

  async execute(
    input: ListFundTransfersInput,
  ): Promise<PaginatedResponse<FundTransferRecord>> {
    return this.fundTransfers.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 20,
      sortBy: input.sortBy ?? 'transferDate',
      sortOrder: input.sortOrder ?? 'desc',
      fromDate: input.fromDate,
      toDate: input.toDate,
      status: input.status,
      cashAccountId: input.cashAccountId,
      fundId: input.fundId,
    })
  }
}
