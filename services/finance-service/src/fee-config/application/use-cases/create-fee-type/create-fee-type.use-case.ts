import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type { BillingCycle } from '../../../../shared/domain/enums.js'
import type { FeeTypeRecord } from '../../../domain/entities/fee-config.entity.js'
import { validateFeeTypeRefs } from '../../../domain/policies/fee-config.policy.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface CreateFeeTypeInput {
  code: string
  name: string
  fundId: string
  categoryId: string
  receivableCoaId: string
  revenueCoaId: string
  billingCycle: BillingCycle
  defaultAmountCents: bigint
  isActive?: boolean
}

@Injectable()
export class CreateFeeTypeUseCase {
  constructor(
    private readonly feeConfigs: IFeeConfigRepository,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
    private readonly accounts: IAccountRepository,
  ) {}

  async execute(input: CreateFeeTypeInput): Promise<FeeTypeRecord> {
    const code = input.code.trim()
    const name = input.name.trim()
    if (!code || !name) {
      throw new BadRequestException('Fee type code and name are required')
    }
    if (input.defaultAmountCents < 0n) {
      throw new BadRequestException('defaultAmount cannot be negative')
    }

    const [fund, category, receivableCoa, revenueCoa, duplicate] =
      await Promise.all([
        this.funds.findById(input.fundId),
        this.categories.findById(input.categoryId),
        this.accounts.findById(input.receivableCoaId),
        this.accounts.findById(input.revenueCoaId),
        this.feeConfigs.findFeeTypeByCode(code),
      ])

    validateFeeTypeRefs({
      fund,
      category,
      receivableCoa,
      revenueCoa,
      checkActive: {
        fund: true,
        category: true,
        receivableCoa: true,
        revenueCoa: true,
      },
    })

    if (duplicate) {
      throw new ConflictException(`Fee type code ${code} already exists`)
    }

    return this.feeConfigs.createFeeType({
      code,
      name,
      fundId: input.fundId,
      categoryId: input.categoryId,
      receivableCoaId: input.receivableCoaId,
      revenueCoaId: input.revenueCoaId,
      billingCycle: input.billingCycle,
      defaultAmountCents: input.defaultAmountCents,
      isActive: input.isActive ?? true,
    })
  }
}
