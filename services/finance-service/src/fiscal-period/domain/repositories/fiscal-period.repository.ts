import type { FiscalPeriod } from '../entities/fiscal-period.entity.js'

export interface CloseFiscalPeriodRepoInput {
  year: number
  month: number
  actorId: string
}

export interface ReopenFiscalPeriodRepoInput {
  year: number
  month: number
  reopenReason: string
  actorId: string
}

export abstract class IFiscalPeriodRepository {
  abstract findAll(year?: number): Promise<FiscalPeriod[]>
  abstract close(input: CloseFiscalPeriodRepoInput): Promise<FiscalPeriod>
  abstract reopen(input: ReopenFiscalPeriodRepoInput): Promise<FiscalPeriod>
}
