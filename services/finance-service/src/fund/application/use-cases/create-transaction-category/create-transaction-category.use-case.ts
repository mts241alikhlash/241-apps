import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type {
  CategoryDirection,
  CategoryScope,
} from '../../../../shared/domain/enums.js'
import {
  assertCategoryCoaAlignment,
  type TransactionCategory,
} from '../../../domain/entities/transaction-category.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../domain/repositories/transaction-category.repository.js'

export interface CreateTransactionCategoryInput {
  fundId: string
  code: string
  name: string
  direction: CategoryDirection
  scope?: CategoryScope
  coaAccountId: string
  isActive?: boolean
}

@Injectable()
export class CreateTransactionCategoryUseCase {
  constructor(
    private readonly categories: ITransactionCategoryRepository,
    private readonly funds: IFundRepository,
    private readonly accounts: IAccountRepository,
  ) {}

  async execute(
    input: CreateTransactionCategoryInput,
  ): Promise<TransactionCategory> {
    const code = input.code.trim()
    const name = input.name.trim()
    if (!code || !name) {
      throw new BadRequestException('Category code and name are required')
    }

    const fund = await this.funds.findById(input.fundId)
    if (!fund) {
      throw new NotFoundException('Fund not found')
    }

    const coa = await this.accounts.findById(input.coaAccountId)
    if (!coa) {
      throw new NotFoundException('COA account not found')
    }
    if (!coa.isPosting || !coa.isActive) {
      throw new BadRequestException(
        'Category COA account must be an active posting account',
      )
    }
    assertCategoryCoaAlignment(input.direction, coa.type)

    const existing = await this.categories.findByCodeInFund(input.fundId, code)
    if (existing) {
      throw new ConflictException(
        `Category code ${code} already exists in fund ${fund.code}`,
      )
    }

    return this.categories.create({
      fundId: input.fundId,
      code,
      name,
      direction: input.direction,
      scope: input.scope ?? 'GENERAL',
      coaAccountId: coa.id,
      isActive: input.isActive ?? true,
    })
  }
}
