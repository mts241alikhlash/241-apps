import { Injectable } from '@nestjs/common'
import type { FiscalPeriod } from '../../../domain/entities/fiscal-period.entity.js'
import { IFiscalPeriodRepository } from '../../../domain/repositories/fiscal-period.repository.js'

export interface ListFiscalPeriodsInput {
  year?: number
}

@Injectable()
export class ListFiscalPeriodsUseCase {
  constructor(private readonly repo: IFiscalPeriodRepository) {}

  async execute(input: ListFiscalPeriodsInput): Promise<FiscalPeriod[]> {
    return this.repo.findAll(input.year)
  }
}
