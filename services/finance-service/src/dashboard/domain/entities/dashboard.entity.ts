import type {
  CashAccountType,
  FundKind,
  FundRestriction,
} from '../../../shared/domain/enums.js'

export interface DashboardCashAccountItem {
  id: string
  code: string
  name: string
  type: CashAccountType
  isDefault: boolean
  isActive: boolean
  balanceCents: bigint
}

export interface DashboardFundItem {
  id: string
  code: string
  name: string
  restriction: FundRestriction
  kind: FundKind
  isActive: boolean
  cashBalanceCents: bigint
}

export interface MonthlyFlowRawRow {
  month: string
  inflowCents: bigint
  outflowCents: bigint
}

export interface DashboardMonthlyPoint {
  month: string
  year: number
  monthNumber: number
  inflowCents: bigint
  outflowCents: bigint
  netCents: bigint
}

export interface DashboardSummary {
  totalCashBalanceCents: bigint
  totalFundCashBalanceCents: bigint
  pendingApprovalCount: number
  totalReceivablesCents: bigint
  overdueReceivablesCents: bigint
  totalSavingsLiabilityCents: bigint
  activeBudgetAbsorptionPercent: number | null
  overBudgetCategoriesCount: number
  cashAccounts: DashboardCashAccountItem[]
  funds: DashboardFundItem[]
  monthlySeries: DashboardMonthlyPoint[]
}
