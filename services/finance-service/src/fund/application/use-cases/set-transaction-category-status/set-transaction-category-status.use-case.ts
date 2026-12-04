import { Injectable, NotFoundException } from '@nestjs/common'
import type { TransactionCategory } from '../../../domain/entities/transaction-category.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../domain/repositories/transaction-category.repository.js'

export interface SetTransactionCategoryStatusInput {
  fundId: string
  categoryId: string
  isActive: boolean
}

@Injectable()
export class SetTransactionCategoryStatusUseCase {
  constructor(
    private readonly categories: ITransactionCategoryRepository,
    private readonly funds: IFundRepository,
  ) {}

  async execute(
    input: SetTransactionCategoryStatusInput,
  ): Promise<TransactionCategory> {
    const fund = await this.funds.findById(input.fundId)
    if (!fund) {
      throw new NotFoundException('Fund not found')
    }
    const existing = await this.categories.findByIdInFund(
      input.categoryId,
      input.fundId,
    )
    if (!existing) {
      throw new NotFoundException('Transaction category not found')
    }
    return this.categories.setStatus(existing.id, input.isActive)
  }
}
