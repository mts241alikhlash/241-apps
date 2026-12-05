import { Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { CashbookReport } from '../../../domain/entities/report.entity.js'
import { buildCashbookReport } from '../../../domain/policies/cashbook-running-balance.policy.js'
import { resolveDateRange } from '../../../domain/policies/report-date.policy.js'
import { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'

export interface GetCashbookReportInput {
  fromDate?: Date
  toDate?: Date
  cashAccountId?: string
  fundId?: string
}

@Injectable()
export class GetCashbookReportUseCase {
  constructor(
    private readonly reportQueries: IReportQueryRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(input: GetCashbookReportInput): Promise<CashbookReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const { fromDate, toDate } = resolveDateRange({
      fromDate: input.fromDate,
      toDate: input.toDate,
      timeZone,
    })

    const [cashAccount, fund] = await Promise.all([
      input.cashAccountId
        ? this.cashAccounts.findById(input.cashAccountId)
        : null,
      input.fundId ? this.funds.findById(input.fundId) : null,
    ])

    if (input.cashAccountId && !cashAccount) {
      throw new NotFoundException('Cash account not found')
    }
    if (input.fundId && !fund) {
      throw new NotFoundException('Fund not found')
    }

    const result = await this.reportQueries.fetchCashbook({
      fromDate,
      toDate,
      cashCoaAccountId: cashAccount?.coaAccountId,
      fundId: fund?.id,
    })

    return buildCashbookReport({
      fromDate,
      toDate,
      cashAccountId: cashAccount?.id ?? null,
      fundId: fund?.id ?? null,
      openingBalanceCents: result.openingBalanceCents,
      lines: result.lines,
    })
  }
}
