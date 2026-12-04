import { Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { CashFlowReport } from '../../../domain/entities/report.entity.js'
import { buildCashFlowReport } from '../../../domain/policies/trial-balance-cash-flow.policy.js'
import { resolveDateRange } from '../../../domain/policies/report-date.policy.js'
import { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'

export interface GetCashFlowReportInput {
  fromDate?: Date
  toDate?: Date
  fundId?: string
}

@Injectable()
export class GetCashFlowReportUseCase {
  constructor(
    private readonly reportQueries: IReportQueryRepository,
    private readonly funds: IFundRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(input: GetCashFlowReportInput): Promise<CashFlowReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const { fromDate, toDate } = resolveDateRange({
      fromDate: input.fromDate,
      toDate: input.toDate,
      timeZone,
    })

    const fund = input.fundId ? await this.funds.findById(input.fundId) : null
    if (input.fundId && !fund) {
      throw new NotFoundException('Fund not found')
    }

    const result = await this.reportQueries.fetchCashFlow({
      fromDate,
      toDate,
      fundId: fund?.id,
    })

    return buildCashFlowReport({
      fromDate,
      toDate,
      fundId: fund?.id ?? null,
      openingCashCents: result.openingCashCents,
      rows: result.rows,
    })
  }
}
