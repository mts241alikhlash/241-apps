import type {
  BudgetPlanStatus,
  CategoryDirection,
  FundKind,
  FundRestriction,
} from '../../../shared/domain/enums.js'

export interface BudgetLineRecord {
  id: string
  budgetPlanId: string
  fundId: string
  categoryId: string
  plannedAmountCents: bigint
  note: string | null
  createdAt: Date
  updatedAt: Date
  fundCode: string
  fundName: string
  fundKind: FundKind
  fundRestriction: FundRestriction
  categoryCode: string
  categoryName: string
  categoryDirection: CategoryDirection
}

export interface BudgetPlanRecord {
  id: string
  academicYearId: string
  name: string
  startDate: Date
  endDate: Date
  version: number
  status: BudgetPlanStatus
  approvedBy: string | null
  approvedAt: Date | null
  createdBy: string | null
  createdAt: Date
  updatedAt: Date
  lines: BudgetLineRecord[]
}

export interface CashRealizationAggregateRow {
  fundId: string
  fundCode: string
  fundName: string
  fundKind: FundKind
  fundRestriction: FundRestriction
  categoryId: string
  categoryCode: string
  categoryName: string
  categoryDirection: CategoryDirection
  inflowRealizedCents: bigint
  outflowRealizedCents: bigint
}

export interface BudgetRealizationLine {
  lineId: string | null
  fundId: string
  fundCode: string
  fundName: string
  categoryId: string
  categoryCode: string
  categoryName: string
  direction: CategoryDirection
  plannedAmountCents: bigint
  realizedAmountCents: bigint
  remainingAmountCents: bigint
  absorptionPercent: number | null
  isOverBudget: boolean
  isBudgeted: boolean
  note: string | null
}

export interface BudgetRealizationTotals {
  plannedInflowCents: bigint
  realizedInflowCents: bigint
  unbudgetedInflowCents: bigint
  totalInflowRealizedCents: bigint
  inflowRealizationPercent: number | null
  plannedOutflowCents: bigint
  realizedOutflowCents: bigint
  unbudgetedOutflowCents: bigint
  totalOutflowRealizedCents: bigint
  outflowAbsorptionPercent: number | null
  overBudgetCategoriesCount: number
}

export interface BudgetRealizationReport {
  plan: BudgetPlanRecord
  lines: BudgetRealizationLine[]
  unbudgetedLines: BudgetRealizationLine[]
  totals: BudgetRealizationTotals
}
