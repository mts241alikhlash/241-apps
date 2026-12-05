import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type { BillingCycle } from '../../../../shared/domain/enums.js'
import type { FeeTypeRecord } from '../../../domain/entities/fee-config.entity.js'
import { validateFeeTypeRefs } from '../../../domain/policies/fee-config.policy.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface UpdateFeeTypeInput {
  code?: string
  name?: string
  fundId?: string
  categoryId?: string
  receivableCoaId?: string
  revenueCoaId?: string
  billingCycle?: BillingCycle
  defaultAmountCents?: bigint
  isActive?: boolean
}

@Injectable()
export class UpdateFeeTypeUseCase {
  constructor(
    private readonly feeConfigs: IFeeConfigRepository,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
    private readonly accounts: IAccountRepository,
  ) {}

  async execute(id: string, input: UpdateFeeTypeInput): Promise<FeeTypeRecord> {
    const existing = await this.feeConfigs.findFeeTypeById(id)
    if (!existing) {
      throw new NotFoundException('Fee type not found')
    }

    const code = input.code?.trim()
    const name = input.name?.trim()
    if (code?.length === 0) {
      throw new BadRequestException('Fee type code cannot be empty')
    }
    if (name?.length === 0) {
      throw new BadRequestException('Fee type name cannot be empty')
    }
    if (
      input.defaultAmountCents !== undefined &&
      input.defaultAmountCents < 0n
    ) {
      throw new BadRequestException('defaultAmount cannot be negative')
    }

    const effectiveFundId = input.fundId ?? existing.fundId
    const effectiveCategoryId = input.categoryId ?? existing.categoryId
    const effectiveReceivableCoaId =
      input.receivableCoaId ?? existing.receivableCoaId
    const effectiveRevenueCoaId = input.revenueCoaId ?? existing.revenueCoaId
    const activating = input.isActive === true

    const [fund, category, receivableCoa, revenueCoa] = await Promise.all([
      this.funds.findById(effectiveFundId),
      this.categories.findById(effectiveCategoryId),
      this.accounts.findById(effectiveReceivableCoaId),
      this.accounts.findById(effectiveRevenueCoaId),
    ])

    validateFeeTypeRefs({
      fund,
      category,
      receivableCoa,
      revenueCoa,
      checkActive: {
        fund: input.fundId !== undefined || activating,
        category: input.categoryId !== undefined || activating,
        receivableCoa: input.receivableCoaId !== undefined || activating,
        revenueCoa: input.revenueCoaId !== undefined || activating,
      },
    })

    if (code !== undefined && code !== existing.code) {
      const duplicate = await this.feeConfigs.findFeeTypeByCode(code)
      if (duplicate) {
        throw new ConflictException(`Fee type code ${code} already exists`)
      }
    }

    return this.feeConfigs.updateFeeType(id, {
      code,
      name,
      fundId: input.fundId,
      categoryId: input.categoryId,
      receivableCoaId: input.receivableCoaId,
      revenueCoaId: input.revenueCoaId,
      billingCycle: input.billingCycle,
      defaultAmountCents: input.defaultAmountCents,
      isActive: input.isActive,
    })
  }
}
