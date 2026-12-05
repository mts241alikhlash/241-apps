import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { schoolYearMonth } from '@mts241alikhlash/nest-core/time'
import { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import { IBudgetSummaryPort } from '../../../../budget/domain/repositories/budget-summary.port.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import { toWibDate } from '../../../../shared/domain/date.policy.js'
import { sumCents } from '../../../../shared/domain/money.policy.js'
import type { DashboardSummary } from '../../../domain/entities/dashboard.entity.js'
import {
  buildMonthlySeries,
  buildMonthWindow,
  buildYearMonthWindow,
  monthSlotToRange,
} from '../../../domain/policies/dashboard-months.policy.js'
import { IDashboardQueryRepository } from '../../../domain/repositories/dashboard-query.repository.js'

export interface GetDashboardInput {
  year?: number
  months?: number
}

const DEFAULT_MONTHS = 12

@Injectable()
export class GetDashboardUseCase {
  constructor(
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly ledger: ILedgerPort,
    private readonly dashboardQueries: IDashboardQueryRepository,
    private readonly billReads: IBillReadPort,
    private readonly savings: ISavingsRepository,
    private readonly budgetSummary: IBudgetSummaryPort,
    private readonly config: ConfigService,
  ) {}

  async execute(input: GetDashboardInput): Promise<DashboardSummary> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const now = new Date()
    const todayWib = toWibDate(now, timeZone)
    const slots =
      input.year !== undefined
        ? buildYearMonthWindow(input.year)
        : (() => {
            const current = schoolYearMonth(now, timeZone)
            return buildMonthWindow(
              current.year,
              current.month,
              input.months ?? DEFAULT_MONTHS,
            )
          })()
    const { fromDate, toExclusiveDate } = monthSlotToRange(slots)

    const [
      cashAccountRows,
      fundRows,
      pendingApprovalCount,
      flowRows,
      receivables,
      totalSavingsLiabilityCents,
      budgetSummary,
    ] = await Promise.all([
      this.cashAccounts.findAll(),
      this.funds.findAll(),
      this.dashboardQueries.getPendingApprovalCount(),
      this.dashboardQueries.getMonthlyCashFlows(fromDate, toExclusiveDate),
      this.billReads.getReceivablesSummary(todayWib),
      this.savings.sumTotalLiability(),
      this.budgetSummary.getActiveSummary(todayWib),
    ])

    const snapshot = await this.ledger.getBalancesSnapshot(
      cashAccountRows.map((account) => account.id),
      fundRows.map((fund) => fund.id),
    )

    const cashAccounts = cashAccountRows.map((account) => ({
      id: account.id,
      code: account.code,
      name: account.name,
      type: account.type,
      isDefault: account.isDefault,
      isActive: account.isActive,
      balanceCents: snapshot.cashAccountBalances.get(account.id) ?? 0n,
    }))

    const funds = fundRows.map((fund) => ({
      id: fund.id,
      code: fund.code,
      name: fund.name,
      restriction: fund.restriction,
      kind: fund.kind,
      isActive: fund.isActive,
      cashBalanceCents: snapshot.fundCashBalances.get(fund.id) ?? 0n,
    }))

    return {
      totalCashBalanceCents: sumCents(
        cashAccounts.map((account) => account.balanceCents),
      ),
      totalFundCashBalanceCents: sumCents(
        funds.map((fund) => fund.cashBalanceCents),
      ),
      pendingApprovalCount,
      totalReceivablesCents: receivables.totalReceivablesCents,
      overdueReceivablesCents: receivables.overdueReceivablesCents,
      totalSavingsLiabilityCents,
      activeBudgetAbsorptionPercent:
        budgetSummary.activeBudgetAbsorptionPercent,
      overBudgetCategoriesCount: budgetSummary.overBudgetCategoriesCount,
      cashAccounts,
      funds,
      monthlySeries: buildMonthlySeries(slots, flowRows),
    }
  }
}
