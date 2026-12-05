import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { TransferStatus } from '../../../../shared/domain/enums.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import { ICashTransferRepository } from '../../../domain/repositories/cash-transfer.repository.js'
import type {
  SortOrder,
  TransferSortKey,
} from '../../../domain/repositories/transfer-query.types.js'

export interface ListCashTransfersInput {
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
export class ListCashTransfersUseCase {
  constructor(private readonly cashTransfers: ICashTransferRepository) {}

  async execute(
    input: ListCashTransfersInput,
  ): Promise<PaginatedResponse<CashTransferRecord>> {
    return this.cashTransfers.findPaginated({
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
