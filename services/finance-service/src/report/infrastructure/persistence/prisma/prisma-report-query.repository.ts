import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { RawGeneralLedgerAccountInput } from '../../../domain/policies/cashbook-running-balance.policy.js'
import type { RawRestrictedAccountAggregate } from '../../../domain/policies/isak35-statements.policy.js'
import type { RawTrialBalanceRow } from '../../../domain/policies/trial-balance-cash-flow.policy.js'
import {
  type ActivityQueryResult,
  type CashbookQueryResult,
  type CashFlowQueryResult,
  IReportQueryRepository,
} from '../../../domain/repositories/report-query.repository.js'
import {
  readCashbookFromPrisma,
  readCashFlowFromPrisma,
} from './prisma-report-cash.reader.js'
import {
  readGeneralLedgerFromPrisma,
  readTrialBalanceFromPrisma,
} from './prisma-report-gl-tb.reader.js'
import {
  readActivityFromPrisma,
  readBalanceSheetFromPrisma,
} from './prisma-report-isak35.reader.js'

@Injectable()
export class PrismaReportQueryRepository extends IReportQueryRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async fetchCashbook(filter: {
    fromDate: Date
    toDate: Date
    cashCoaAccountId?: string
    fundId?: string
  }): Promise<CashbookQueryResult> {
    return readCashbookFromPrisma(this.prisma, filter)
  }

  async fetchGeneralLedger(filter: {
    fromDate: Date
    toDate: Date
    accountId?: string
    fundId?: string
  }): Promise<RawGeneralLedgerAccountInput[]> {
    return readGeneralLedgerFromPrisma(this.prisma, filter)
  }

  async fetchTrialBalance(filter: {
    fromDate: Date | null
    asOfDate: Date
    fundId?: string
  }): Promise<RawTrialBalanceRow[]> {
    return readTrialBalanceFromPrisma(this.prisma, filter)
  }

  async fetchActivity(filter: {
    fromDate: Date
    toDate: Date
  }): Promise<ActivityQueryResult> {
    return readActivityFromPrisma(this.prisma, filter)
  }

  async fetchBalanceSheet(
    asOfDate: Date,
  ): Promise<RawRestrictedAccountAggregate[]> {
    return readBalanceSheetFromPrisma(this.prisma, asOfDate)
  }

  async fetchCashFlow(filter: {
    fromDate: Date
    toDate: Date
    fundId?: string
  }): Promise<CashFlowQueryResult> {
    return readCashFlowFromPrisma(this.prisma, filter)
  }
}
