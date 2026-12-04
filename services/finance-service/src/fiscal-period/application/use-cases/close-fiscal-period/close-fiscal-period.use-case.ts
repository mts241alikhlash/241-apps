import { Injectable } from '@nestjs/common'
import {
  assertValidPeriod,
  type FiscalPeriod,
} from '../../../domain/entities/fiscal-period.entity.js'
import { IFiscalPeriodRepository } from '../../../domain/repositories/fiscal-period.repository.js'

export interface CloseFiscalPeriodInput {
  year: number
  month: number
  actorId: string
}

@Injectable()
export class CloseFiscalPeriodUseCase {
  constructor(private readonly repo: IFiscalPeriodRepository) {}

  async execute(input: CloseFiscalPeriodInput): Promise<FiscalPeriod> {
    assertValidPeriod(input.year, input.month)
    return this.repo.close({
      year: input.year,
      month: input.month,
      actorId: input.actorId,
    })
  }
}
