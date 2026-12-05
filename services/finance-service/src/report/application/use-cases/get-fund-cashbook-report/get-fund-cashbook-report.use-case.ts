import { Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { FundCashbookReport } from '../../../domain/entities/report.entity.js'
import { buildFundCashbookReport } from '../../../domain/policies/cashbook-running-balance.policy.js'
import { resolveDateRange } from '../../../domain/policies/report-date.policy.js'
import { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'

export interface GetFundCashbookReportInput {
  fromDate?: Date
  toDate?: Date
  fundId?: string
}

@Injectable()
export class GetFundCashbookReportUseCase {
  constructor(
    private readonly reportQueries: IReportQueryRepository,
    private readonly funds: IFundRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(
    input: GetFundCashbookReportInput,
  ): Promise<FundCashbookReport> {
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

    const result = await this.reportQueries.fetchCashbook({
      fromDate,
      toDate,
      fundId: fund?.id,
    })

    return buildFundCashbookReport({
      fromDate,
      toDate,
      fund: fund
        ? {
            id: fund.id,
            code: fund.code,
            name: fund.name,
            restriction: fund.restriction,
            kind: fund.kind,
          }
        : null,
      openingBalanceCents: result.openingBalanceCents,
      lines: result.lines,
    })
  }
}
