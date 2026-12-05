import { Injectable } from '@nestjs/common'
import type { FeePackageRecord } from '../../../domain/entities/fee-config.entity.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface ListFeePackagesInput {
  isActive?: boolean
  search?: string
}

@Injectable()
export class ListFeePackagesUseCase {
  constructor(private readonly feeConfigs: IFeeConfigRepository) {}

  async execute(input?: ListFeePackagesInput): Promise<FeePackageRecord[]> {
    return this.feeConfigs.listFeePackages(input)
  }
}
