import { Injectable } from '@nestjs/common'
import type { StudentFeeConcessionRecord } from '../../../domain/entities/fee-config.entity.js'
import { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'

export interface ListConcessionsInput {
  userId?: string
  feeTypeId?: string
  isActive?: boolean
}

@Injectable()
export class ListConcessionsUseCase {
  constructor(private readonly feeConfigs: IFeeConfigRepository) {}

  async execute(
    input?: ListConcessionsInput,
  ): Promise<StudentFeeConcessionRecord[]> {
    return this.feeConfigs.listConcessions(input)
  }
}
