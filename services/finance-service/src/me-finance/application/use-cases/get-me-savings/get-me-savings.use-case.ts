import { Injectable } from '@nestjs/common'
import {
  ISavingsRepository,
  type SavingsTxSortKey,
  type SortOrder,
} from '../../../../savings/domain/repositories/savings.repository.js'
import type {
  SavingsTxStatus,
  SavingsTxType,
} from '../../../../shared/domain/enums.js'
import type { MeSavingsResult } from '../../../domain/entities/me-finance.entity.js'

export interface GetMeSavingsInput {
  userId: string
  page?: number
  limit?: number
  sortBy?: SavingsTxSortKey
  sortOrder?: SortOrder
  type?: SavingsTxType
  status?: SavingsTxStatus
  fromDate?: Date
  toDate?: Date
}

@Injectable()
export class GetMeSavingsUseCase {
  constructor(private readonly savings: ISavingsRepository) {}

  async execute(input: GetMeSavingsInput): Promise<MeSavingsResult> {
    const page = input.page ?? 1
    const limit = input.limit ?? 10
    const sortBy = input.sortBy ?? 'transactionDate'
    const sortOrder = input.sortOrder ?? 'desc'

    const account = await this.savings.findAccountByUserId(input.userId)
    if (!account) {
      return {
        data: [],
        meta: {
          page,
          limit,
          total: 0,
          totalPages: 0,
          accountId: null,
          userId: input.userId,
          currentBalanceCents: 0n,
          isActive: true,
        },
      }
    }

    const result = await this.savings.findPaginatedTransactions({
      savingsAccountId: account.id,
      page,
      limit,
      sortBy,
      sortOrder,
      type: input.type,
      status: input.status,
      fromDate: input.fromDate,
      toDate: input.toDate,
    })

    return {
      data: result.data,
      meta: {
        ...result.meta,
        accountId: account.id,
        userId: account.userId,
        currentBalanceCents: account.currentBalanceCents,
        isActive: account.isActive,
      },
    }
  }
}
