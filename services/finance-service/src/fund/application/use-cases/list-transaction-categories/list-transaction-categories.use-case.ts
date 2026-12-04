import { Injectable, NotFoundException } from '@nestjs/common'
import type {
  CategoryDirection,
  CategoryScope,
} from '../../../../shared/domain/enums.js'
import type { TransactionCategory } from '../../../domain/entities/transaction-category.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../domain/repositories/transaction-category.repository.js'

export interface ListTransactionCategoriesInput {
  fundId: string
  direction?: CategoryDirection
  scope?: CategoryScope
  isActive?: boolean
}

@Injectable()
export class ListTransactionCategoriesUseCase {
  constructor(
    private readonly categories: ITransactionCategoryRepository,
    private readonly funds: IFundRepository,
  ) {}

  async execute(
    input: ListTransactionCategoriesInput,
  ): Promise<TransactionCategory[]> {
    const fund = await this.funds.findById(input.fundId)
    if (!fund) {
      throw new NotFoundException('Fund not found')
    }

    return this.categories.findAllByFund(input.fundId, {
      direction: input.direction,
      scope: input.scope,
      isActive: input.isActive,
    })
  }
}
