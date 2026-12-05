import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { ActivityReport } from '../../../domain/entities/report.entity.js'
import { buildActivityReport } from '../../../domain/policies/isak35-statements.policy.js'
import { resolveDateRange } from '../../../domain/policies/report-date.policy.js'
import { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'

export interface GetActivityReportInput {
  fromDate?: Date
  toDate?: Date
}

@Injectable()
export class GetActivityReportUseCase {
  constructor(
    private readonly reportQueries: IReportQueryRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(input: GetActivityReportInput): Promise<ActivityReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const { fromDate, toDate } = resolveDateRange({
      fromDate: input.fromDate,
      toDate: input.toDate,
      timeZone,
    })

    const result = await this.reportQueries.fetchActivity({ fromDate, toDate })
    return buildActivityReport({
      fromDate,
      toDate,
      beginningNetAssets: result.beginningNetAssets,
      aggregates: result.aggregates,
    })
  }
}
