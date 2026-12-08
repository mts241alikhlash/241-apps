import type {
  CashAccountType,
  FundKind,
  FundRestriction,
  PayerKind,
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

export interface DashboardDailyPaymentAllocationRow {
  feeTypeCode: string
  fundCode: string
  categoryCode: string
  amountCents: bigint
}

export interface DashboardDailyCashInflowRow {
  fundCode: string
  categoryCode: string
  amountCents: bigint
}

export interface DashboardDailyReceiptSources {
  paymentAllocations: DashboardDailyPaymentAllocationRow[]
  cashInflows: DashboardDailyCashInflowRow[]
  admissionImportNetCents: bigint
  savingsDepositsCents: bigint
}

export interface DashboardDailyReceipts {
  date: string
  sppCents: bigint
  ppdbCents: bigint
  savingsCents: bigint
  otherCents: bigint
  totalCents: bigint
}

export interface DashboardOpenPayerReceivableRow {
  payerUserId: string
  payerKind: PayerKind
  remainingAmountCents: bigint
}

export interface DashboardBillItemRecapRow {
  payerUserId: string
  payerKind: PayerKind
  feeTypeId: string
  feeTypeCode: string
  feeTypeName: string
  fundCode: string
  billedAmountCents: bigint
  paidAmountCents: bigint
}

export interface DashboardClassActivityRecap {
  classLabel: string
  gradeLevel: number | null
  feeTypeId: string
  feeTypeCode: string
  feeTypeName: string
  fundCode: string
  billedAmountCents: bigint
  paidAmountCents: bigint
  remainingAmountCents: bigint
  progressPercent: number
  payerCount: number
}

export interface DashboardSummary {
  totalCashBalanceCents: bigint
  totalFundCashBalanceCents: bigint
  pendingApprovalCount: number
  totalReceivablesCents: bigint
  overdueReceivablesCents: bigint
  activeStudentReceivablesCents: bigint
  alumniReceivablesCents: bigint
  alumniReceivableCount: number
  resolvedAcademicYearId: string | null
  totalSavingsLiabilityCents: bigint
  activeBudgetAbsorptionPercent: number | null
  overBudgetCategoriesCount: number
  dailyReceipts: DashboardDailyReceipts
  activityRecapsByClass: DashboardClassActivityRecap[]
  cashAccounts: DashboardCashAccountItem[]
  funds: DashboardFundItem[]
  monthlySeries: DashboardMonthlyPoint[]
}
