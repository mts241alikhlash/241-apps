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

export interface UpdateTransactionCategoryInput {
  fundId: string
  categoryId: string
  code?: string
  name?: string
  direction?: CategoryDirection
  scope?: CategoryScope
  coaAccountId?: string
  isActive?: boolean
}

@Injectable()
export class UpdateTransactionCategoryUseCase {
  constructor(
    private readonly categories: ITransactionCategoryRepository,
    private readonly funds: IFundRepository,
    private readonly accounts: IAccountRepository,
  ) {}

  async execute(
    input: UpdateTransactionCategoryInput,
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

    const code = input.code?.trim()
    const name = input.name?.trim()
    if (code?.length === 0) {
      throw new BadRequestException('Category code cannot be empty')
    }
    if (name?.length === 0) {
      throw new BadRequestException('Category name cannot be empty')
    }

    const effectiveDirection = input.direction ?? existing.direction
    const effectiveCoaId = input.coaAccountId ?? existing.coaAccountId

    const coa = await this.accounts.findById(effectiveCoaId)
    if (!coa) {
      throw new NotFoundException('COA account not found')
    }
    if (!coa.isPosting) {
      throw new BadRequestException(
        'Category COA account must be a posting account',
      )
    }
    if (
      (input.coaAccountId !== undefined || input.isActive === true) &&
      !coa.isActive
    ) {
      throw new BadRequestException(
        'Category COA account must be an active posting account',
      )
    }
    assertCategoryCoaAlignment(effectiveDirection, coa.type)

    if (code !== undefined && code !== existing.code) {
      const duplicate = await this.categories.findByCodeInFund(
        input.fundId,
        code,
      )
      if (duplicate) {
        throw new ConflictException(
          `Category code ${code} already exists in fund ${fund.code}`,
        )
      }
    }

    return this.categories.update(existing.id, {
      code,
      name,
      direction: input.direction,
      scope: input.scope,
      coaAccountId: input.coaAccountId,
      isActive: input.isActive,
    })
  }
}
