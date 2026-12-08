export const ACCOUNT_TYPES = [
  'ASSET',
  'LIABILITY',
  'NET_ASSET',
  'REVENUE',
  'EXPENSE',
] as const
export type AccountType = (typeof ACCOUNT_TYPES)[number]

export const NORMAL_BALANCES = ['DEBIT', 'CREDIT'] as const
export type NormalBalance = (typeof NORMAL_BALANCES)[number]

export const FUND_RESTRICTIONS = ['UNRESTRICTED', 'RESTRICTED'] as const
export type FundRestriction = (typeof FUND_RESTRICTIONS)[number]

export const FUND_KINDS = ['OPERATIONAL', 'SAVINGS'] as const
export type FundKind = (typeof FUND_KINDS)[number]

export const CASH_ACCOUNT_TYPES = ['CASH', 'BANK'] as const
export type CashAccountType = (typeof CASH_ACCOUNT_TYPES)[number]

export const CATEGORY_DIRECTIONS = ['INFLOW', 'OUTFLOW'] as const
export type CategoryDirection = (typeof CATEGORY_DIRECTIONS)[number]

export const CATEGORY_SCOPES = ['INTERNAL', 'EXTERNAL', 'GENERAL'] as const
export type CategoryScope = (typeof CATEGORY_SCOPES)[number]

export const FISCAL_PERIOD_STATUSES = ['OPEN', 'CLOSED'] as const
export type FiscalPeriodStatus = (typeof FISCAL_PERIOD_STATUSES)[number]

export const JOURNAL_SOURCE_TYPES = [
  'OPENING_BALANCE',
  'CASH_INFLOW',
  'CASH_OUTFLOW',
  'CASH_TRANSFER',
  'FUND_TRANSFER',
  'BILL_ISSUE',
  'BILL_PAYMENT',
  'BILL_WAIVER',
  'BILL_WRITEOFF',
  'SAVINGS_DEPOSIT',
  'SAVINGS_WITHDRAWAL',
  'ADMISSION_IMPORT',
  'PAYROLL_IMPORT',
  'MANUAL_ADJUSTMENT',
  'REVERSAL',
] as const
export type JournalSourceType = (typeof JOURNAL_SOURCE_TYPES)[number]

export const JOURNAL_STATUSES = ['POSTED', 'REVERSED'] as const
export type JournalStatus = (typeof JOURNAL_STATUSES)[number]

export const CASH_TRANSACTION_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'VOIDED',
] as const
export type CashTransactionStatus = (typeof CASH_TRANSACTION_STATUSES)[number]

export const TRANSFER_STATUSES = ['POSTED', 'VOIDED'] as const
export type TransferStatus = (typeof TRANSFER_STATUSES)[number]

export const DOC_PREFIXES = [
  'JU',
  'KM',
  'KK',
  'KT',
  'INV',
  'KWT',
  'TAB',
  'TRF',
  'STR',
] as const
export type DocPrefix = (typeof DOC_PREFIXES)[number]

export const BILLING_CYCLES = ['MONTHLY', 'SEMESTER', 'ONE_TIME'] as const
export type BillingCycle = (typeof BILLING_CYCLES)[number]

export const PAYER_KINDS = ['APPLICANT', 'STUDENT'] as const
export type PayerKind = (typeof PAYER_KINDS)[number]

export const DISCOUNT_TYPES = ['PERCENTAGE', 'FIXED_AMOUNT'] as const
export type DiscountType = (typeof DISCOUNT_TYPES)[number]

export const BILL_STATUSES = [
  'OPEN',
  'PARTIAL',
  'PAID',
  'WAIVED',
  'WRITTEN_OFF',
  'VOIDED',
] as const
export type BillStatus = (typeof BILL_STATUSES)[number]

export const BILL_ADJUSTMENT_KINDS = ['WAIVER', 'WRITEOFF'] as const
export type BillAdjustmentKind = (typeof BILL_ADJUSTMENT_KINDS)[number]

export const PAYMENT_METHODS = ['CASH', 'TRANSFER'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_STATUSES = ['POSTED', 'VOIDED'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const SAVINGS_TX_TYPES = [
  'DEPOSIT',
  'WITHDRAWAL',
  'OPENING_BALANCE',
] as const
export type SavingsTxType = (typeof SAVINGS_TX_TYPES)[number]

export const SAVINGS_TX_STATUSES = ['POSTED', 'VOIDED'] as const
export type SavingsTxStatus = (typeof SAVINGS_TX_STATUSES)[number]

export const BUDGET_PLAN_STATUSES = ['DRAFT', 'APPROVED', 'SUPERSEDED'] as const
export type BudgetPlanStatus = (typeof BUDGET_PLAN_STATUSES)[number]

export const TRANSFER_CONFIRMATION_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
] as const
export type TransferConfirmationStatus =
  (typeof TRANSFER_CONFIRMATION_STATUSES)[number]

export const CASHIER_DEPOSIT_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'RECEIVED',
  'REJECTED',
] as const
export type CashierDepositStatus = (typeof CASHIER_DEPOSIT_STATUSES)[number]

export const CASHIER_DEPOSIT_SOURCE_TYPES = [
  'BILL_PAYMENT',
  'SAVINGS_DEPOSIT',
  'CASH_INFLOW',
] as const
export type CashierDepositSourceType =
  (typeof CASHIER_DEPOSIT_SOURCE_TYPES)[number]
