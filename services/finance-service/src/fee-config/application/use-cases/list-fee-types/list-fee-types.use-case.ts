import { Injectable } from '@nestjs/common'
import type { BillingCycle } from '../../../../shared/domain/enums.js'
import type { FeeTypeRecord } from '../../../domain/entities/fee-config.entity.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface ListFeeTypesInput {
  isActive?: boolean
  fundId?: string
  billingCycle?: BillingCycle
  search?: string
}

@Injectable()
export class ListFeeTypesUseCase {
  constructor(private readonly feeConfigs: IFeeConfigRepository) {}

  async execute(input?: ListFeeTypesInput): Promise<FeeTypeRecord[]> {
    return this.feeConfigs.listFeeTypes(input)
  }
}
