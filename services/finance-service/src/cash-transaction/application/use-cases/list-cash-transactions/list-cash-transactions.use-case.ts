import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type {
  CashTransactionStatus,
  CategoryDirection,
} from '../../../../shared/domain/enums.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import {
  type CashTransactionSortKey,
  ICashTransactionRepository,
  type SortOrder,
} from '../../../domain/repositories/cash-transaction.repository.js'

export interface ListCashTransactionsInput {
  page?: number
  limit?: number
  sortBy?: CashTransactionSortKey
  sortOrder?: SortOrder
  fromDate?: Date
  toDate?: Date
  direction?: CategoryDirection
  status?: CashTransactionStatus
  cashAccountId?: string
  fundId?: string
  categoryId?: string
  search?: string
}

@Injectable()
export class ListCashTransactionsUseCase {
  constructor(private readonly transactions: ICashTransactionRepository) {}

  async execute(
    input: ListCashTransactionsInput,
  ): Promise<PaginatedResponse<CashTransactionRecord>> {
    return this.transactions.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 20,
      sortBy: input.sortBy ?? 'transactionDate',
      sortOrder: input.sortOrder ?? 'desc',
      fromDate: input.fromDate,
      toDate: input.toDate,
      direction: input.direction,
      status: input.status,
      cashAccountId: input.cashAccountId,
      fundId: input.fundId,
      categoryId: input.categoryId,
      search: input.search,
    })
  }
}
