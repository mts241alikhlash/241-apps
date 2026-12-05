import { Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { GeneralLedgerReport } from '../../../domain/entities/report.entity.js'
import { buildGeneralLedgerReport } from '../../../domain/policies/cashbook-running-balance.policy.js'
import { resolveDateRange } from '../../../domain/policies/report-date.policy.js'
import { IReportQueryRepository } from '../../../domain/repositories/report-query.repository.js'

export interface GetGeneralLedgerReportInput {
  fromDate?: Date
  toDate?: Date
  accountId?: string
  fundId?: string
}

@Injectable()
export class GetGeneralLedgerReportUseCase {
  constructor(
    private readonly reportQueries: IReportQueryRepository,
    private readonly accounts: IAccountRepository,
    private readonly funds: IFundRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(
    input: GetGeneralLedgerReportInput,
  ): Promise<GeneralLedgerReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const { fromDate, toDate } = resolveDateRange({
      fromDate: input.fromDate,
      toDate: input.toDate,
      timeZone,
    })

    const [account, fund] = await Promise.all([
      input.accountId ? this.accounts.findById(input.accountId) : null,
      input.fundId ? this.funds.findById(input.fundId) : null,
    ])

    if (input.accountId && !account) {
      throw new NotFoundException('Account not found')
    }
    if (input.fundId && !fund) {
      throw new NotFoundException('Fund not found')
    }

    const rawAccounts = await this.reportQueries.fetchGeneralLedger({
      fromDate,
      toDate,
      accountId: account?.id,
      fundId: fund?.id,
    })

    const normalizedAccounts =
      account && rawAccounts.length === 0
        ? [
            {
              accountId: account.id,
              accountCode: account.code,
              accountName: account.name,
              accountType: account.type,
              normalBalance: account.normalBalance,
              openingDebitCents: 0n,
              openingCreditCents: 0n,
              lines: [],
            },
          ]
        : rawAccounts

    return buildGeneralLedgerReport({
      fromDate,
      toDate,
      accountId: account?.id ?? null,
      fundId: fund?.id ?? null,
      accounts: normalizedAccounts,
    })
  }
}
