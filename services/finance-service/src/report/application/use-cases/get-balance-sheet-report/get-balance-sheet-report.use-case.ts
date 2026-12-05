import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { BalanceSheetReport } from '../../../domain/entities/report.entity.js'
import { buildBalanceSheetReport } from '../../../domain/policies/isak35-statements.policy.js'
import { resolveAsOfDate } from '../../../domain/policies/report-date.policy.js'
import { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'

export interface GetBalanceSheetReportInput {
  asOfDate?: Date
}

@Injectable()
export class GetBalanceSheetReportUseCase {
  constructor(
    private readonly reportQueries: IReportQueryRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(
    input: GetBalanceSheetReportInput,
  ): Promise<BalanceSheetReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const asOfDate = resolveAsOfDate({ asOfDate: input.asOfDate, timeZone })
    const aggregates = await this.reportQueries.fetchBalanceSheet(asOfDate)
    return buildBalanceSheetReport({ asOfDate, aggregates })
  }
}
