import type {
  AccountType,
  CategoryDirection,
  CategoryScope,
  FundKind,
  FundRestriction,
  JournalSourceType,
  JournalStatus,
  NormalBalance,
} from '../../../shared/domain/enums.js'

import type {
  ArrearsReport,
  SavingsRecapReport,
} from './stage2-report.entity.js'

export const REPORT_TYPES = [
  'cashbook',
  'fund-cashbook',
  'general-ledger',
  'trial-balance',
  'activity',
  'balance-sheet',
  'cash-flow',
  'arrears',
  'savings-recap',
] as const
export type ReportType = (typeof REPORT_TYPES)[number]

export const EXPORT_FORMATS = ['xlsx'] as const
export type ExportFormat = (typeof EXPORT_FORMATS)[number]

export interface TriColumnCents {
  unrestrictedCents: bigint
  restrictedCents: bigint
  totalCents: bigint
}

export interface CashbookEntry {
  journalEntryId: string
  entryNumber: string
  entryDate: Date
  sourceType: JournalSourceType
  status: JournalStatus
  description: string
  memo: string | null
  cashAccountId: string
  cashAccountCode: string
  cashAccountName: string
  fundId: string | null
  fundCode: string | null
  fundName: string | null
  categoryId: string | null
  categoryCode: string | null
  categoryName: string | null
  categoryDirection: CategoryDirection | null
  categoryScope: CategoryScope | null
  debitCents: bigint
  creditCents: bigint
  runningBalanceCents: bigint
}

export interface CashbookReport {
  fromDate: Date
  toDate: Date
  cashAccountId: string | null
  fundId: string | null
  openingBalanceCents: bigint
  totalDebitCents: bigint
  totalCreditCents: bigint
  endingBalanceCents: bigint
  entries: CashbookEntry[]
}

export interface FundCashbookHeader {
  id: string
  code: string
  name: string
  restriction: FundRestriction
  kind: FundKind
}

export interface FundCashbookCategoryBreakdown {
  categoryId: string | null
  categoryCode: string | null
  categoryName: string
  direction: CategoryDirection | null
  scope: CategoryScope | null
  debitCents: bigint
  creditCents: bigint
  netCents: bigint
}

export interface FundCashbookReport {
  fromDate: Date
  toDate: Date
  fund: FundCashbookHeader | null
  openingBalanceCents: bigint
  totalDebitCents: bigint
  totalCreditCents: bigint
  endingBalanceCents: bigint
  categoryBreakdown: FundCashbookCategoryBreakdown[]
  entries: CashbookEntry[]
}

export interface GeneralLedgerEntry {
  journalEntryId: string
  entryNumber: string
  entryDate: Date
  sourceType: JournalSourceType
  status: JournalStatus
  description: string
  memo: string | null
  fundId: string | null
  fundCode: string | null
  fundName: string | null
  debitCents: bigint
  creditCents: bigint
  runningBalanceCents: bigint
}

export interface GeneralLedgerAccount {
  accountId: string
  accountCode: string
  accountName: string
  accountType: AccountType
  normalBalance: NormalBalance
  openingBalanceCents: bigint
  totalDebitCents: bigint
  totalCreditCents: bigint
  endingBalanceCents: bigint
  entries: GeneralLedgerEntry[]
}

export interface GeneralLedgerReport {
  fromDate: Date
  toDate: Date
  accountId: string | null
  fundId: string | null
  accounts: GeneralLedgerAccount[]
}

export interface TrialBalanceRow {
  accountId: string
  accountCode: string
  accountName: string
  accountType: AccountType
  normalBalance: NormalBalance
  openingDebitCents: bigint
  openingCreditCents: bigint
  periodDebitCents: bigint
  periodCreditCents: bigint
  endingDebitCents: bigint
  endingCreditCents: bigint
}

export interface TrialBalanceReport {
  fromDate: Date | null
  asOfDate: Date
  fundId: string | null
  rows: TrialBalanceRow[]
  totalOpeningDebitCents: bigint
  totalOpeningCreditCents: bigint
  totalPeriodDebitCents: bigint
  totalPeriodCreditCents: bigint
  totalDebitCents: bigint
  totalCreditCents: bigint
  isBalanced: boolean
}

export interface ActivityLineRow extends TriColumnCents {
  accountId: string
  accountCode: string
  accountName: string
}

export interface ActivityReport {
  fromDate: Date
  toDate: Date
  revenues: ActivityLineRow[]
  contraRevenues: ActivityLineRow[]
  expenses: ActivityLineRow[]
  totalRevenue: TriColumnCents
  totalContraRevenue: TriColumnCents
  netRevenue: TriColumnCents
  totalExpense: TriColumnCents
  surplusDeficit: TriColumnCents
  netAssetReclassification: TriColumnCents
  netAssetOtherChanges: TriColumnCents
  changeInNetAssets: TriColumnCents
  beginningNetAssets: TriColumnCents
  endingNetAssets: TriColumnCents
}

export interface BalanceSheetAccountRow extends TriColumnCents {
  accountId: string
  accountCode: string
  accountName: string
}

export interface BalanceSheetReport {
  asOfDate: Date
  assetItems: BalanceSheetAccountRow[]
  liabilityItems: BalanceSheetAccountRow[]
  netAssetItems: BalanceSheetAccountRow[]
  accumulatedSurplus: TriColumnCents
  totals: {
    assets: TriColumnCents
    liabilities: TriColumnCents
    netAssets: TriColumnCents
    liabilitiesAndNetAssets: TriColumnCents
  }
  isBalanced: boolean
}

export interface CashFlowItem {
  code: string
  label: string
  amountCents: bigint
}

export interface CashFlowReport {
  fromDate: Date
  toDate: Date
  fundId: string | null
  openingCashCents: bigint
  operatingItems: CashFlowItem[]
  investingItems: CashFlowItem[]
  financingItems: CashFlowItem[]
  adjustmentItems: CashFlowItem[]
  netOperatingCents: bigint
  netInvestingCents: bigint
  netFinancingCents: bigint
  netAdjustmentsCents: bigint
  netCashChangeCents: bigint
  endingCashCents: bigint
  isReconciled: boolean
}

export type ReportExportPayload =
  | { reportType: 'cashbook'; data: CashbookReport }
  | { reportType: 'fund-cashbook'; data: FundCashbookReport }
  | { reportType: 'general-ledger'; data: GeneralLedgerReport }
  | { reportType: 'trial-balance'; data: TrialBalanceReport }
  | { reportType: 'activity'; data: ActivityReport }
  | { reportType: 'balance-sheet'; data: BalanceSheetReport }
  | { reportType: 'cash-flow'; data: CashFlowReport }
  | { reportType: 'arrears'; data: ArrearsReport }
  | { reportType: 'savings-recap'; data: SavingsRecapReport }
