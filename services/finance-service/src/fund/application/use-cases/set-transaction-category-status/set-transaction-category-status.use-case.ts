import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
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
    private readonly accounts: IAccountRepository,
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
    if (input.isActive) {
      const coa = await this.accounts.findById(existing.coaAccountId)
      if (!coa?.isActive) {
        throw new BadRequestException(
          'Cannot activate category because its COA account is inactive or missing',
        )
      }
    }
    return this.categories.setStatus(existing.id, input.isActive)
  }
}
