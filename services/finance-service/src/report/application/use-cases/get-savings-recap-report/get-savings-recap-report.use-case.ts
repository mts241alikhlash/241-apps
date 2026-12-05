import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ISavingsReadPort } from '../../../../savings/domain/repositories/savings-read.port.js'
import type { SavingsRecapReport } from '../../../domain/entities/stage2-report.entity.js'
import { resolveAsOfDate } from '../../../domain/policies/report-date.policy.js'
import { buildSavingsRecapReport } from '../../../domain/policies/stage2-reports.policy.js'
import { PayerDirectoryService } from '../../services/payer-directory.service.js'

export interface GetSavingsRecapReportInput {
  asOfDate?: Date
  search?: string
  isActive?: boolean
}

@Injectable()
export class GetSavingsRecapReportUseCase {
  constructor(
    private readonly savingsReads: ISavingsReadPort,
    private readonly directory: PayerDirectoryService,
    private readonly config: ConfigService,
  ) {}

  async execute(
    input: GetSavingsRecapReportInput,
  ): Promise<SavingsRecapReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const asOfDate = resolveAsOfDate({ asOfDate: input.asOfDate, timeZone })

    const search = input.search?.trim()
    let searchResult:
      | Awaited<ReturnType<PayerDirectoryService['searchStudentsByQuery']>>
      | undefined
    if (search) {
      searchResult = await this.directory.searchStudentsByQuery(search)
      if (searchResult.userIds.length === 0) {
        return {
          asOfDate,
          items: [],
          totals: {
            accountCount: 0,
            totalDepositsCents: 0n,
            totalWithdrawalsCents: 0n,
            totalSavingsLiabilityCents: 0n,
          },
        }
      }
    }

    const accounts = await this.savingsReads.findAllAccountsWithTotals({
      userIds: searchResult?.userIds,
      isActive: input.isActive,
      asOfDate,
    })

    const studentsByUserId = searchResult
      ? searchResult.byUserId
      : await this.directory.resolveStudentsByUserIds(
          accounts.map((a) => a.userId),
        )

    return buildSavingsRecapReport({
      asOfDate,
      accounts,
      studentsByUserId,
    })
  }
}
