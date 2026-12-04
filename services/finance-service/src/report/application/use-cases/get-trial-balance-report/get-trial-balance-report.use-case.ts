import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { TrialBalanceReport } from '../../../domain/entities/report.entity.js'
import { buildTrialBalanceReport } from '../../../domain/policies/trial-balance-cash-flow.policy.js'
import { resolveAsOfDate } from '../../../domain/policies/report-date.policy.js'
import { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'

export interface GetTrialBalanceReportInput {
  fromDate?: Date
  toDate?: Date
  asOfDate?: Date
  fundId?: string
}

@Injectable()
export class GetTrialBalanceReportUseCase {
  constructor(
    private readonly reportQueries: IReportQueryRepository,
    private readonly funds: IFundRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(
    input: GetTrialBalanceReportInput,
  ): Promise<TrialBalanceReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    if (
      input.asOfDate &&
      input.toDate &&
      input.asOfDate.getTime() !== input.toDate.getTime()
    ) {
      throw new BadRequestException(
        'asOfDate and toDate cannot differ when both are provided',
      )
    }
    const asOfDate = resolveAsOfDate({
      asOfDate: input.asOfDate ?? input.toDate,
      timeZone,
    })
    const fromDate = input.fromDate ?? null
    if (fromDate && fromDate.getTime() > asOfDate.getTime()) {
      throw new BadRequestException('fromDate cannot be after asOfDate')
    }

    const fund = input.fundId ? await this.funds.findById(input.fundId) : null
    if (input.fundId && !fund) {
      throw new NotFoundException('Fund not found')
    }

    const rows = await this.reportQueries.fetchTrialBalance({
      fromDate,
      asOfDate,
      fundId: fund?.id,
    })

    return buildTrialBalanceReport({
      fromDate,
      asOfDate,
      fundId: fund?.id ?? null,
      rows,
    })
  }
}
