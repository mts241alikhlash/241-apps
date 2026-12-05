import type {
  RawCashbookLine,
  RawGeneralLedgerAccountInput,
} from '../policies/cashbook-running-balance.policy.js'
import type {
  RawActivityAggregate,
  RawRestrictedAccountAggregate,
} from '../policies/isak35-statements.policy.js'
import type {
  RawCashFlowAggregate,
  RawTrialBalanceRow,
} from '../policies/trial-balance-cash-flow.policy.js'

export interface CashbookQueryResult {
  openingBalanceCents: bigint
  lines: RawCashbookLine[]
}

export interface ActivityQueryResult {
  beginningNetAssets: { unrestrictedCents: bigint; restrictedCents: bigint }
  aggregates: RawActivityAggregate[]
}

export interface CashFlowQueryResult {
  openingCashCents: bigint
  rows: RawCashFlowAggregate[]
}

export abstract class IReportQueryRepository {
  abstract fetchCashbook(filter: {
    fromDate: Date
    toDate: Date
    cashCoaAccountId?: string
    fundId?: string
  }): Promise<CashbookQueryResult>

  abstract fetchGeneralLedger(filter: {
    fromDate: Date
    toDate: Date
    accountId?: string
    fundId?: string
  }): Promise<RawGeneralLedgerAccountInput[]>

  abstract fetchTrialBalance(filter: {
    fromDate: Date | null
    asOfDate: Date
    fundId?: string
  }): Promise<RawTrialBalanceRow[]>

  abstract fetchActivity(filter: {
    fromDate: Date
    toDate: Date
  }): Promise<ActivityQueryResult>

  abstract fetchBalanceSheet(
    asOfDate: Date,
  ): Promise<RawRestrictedAccountAggregate[]>

  abstract fetchCashFlow(filter: {
    fromDate: Date
    toDate: Date
    fundId?: string
  }): Promise<CashFlowQueryResult>
}
