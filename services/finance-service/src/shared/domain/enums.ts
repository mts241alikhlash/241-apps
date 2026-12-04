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
] as const
export type DocPrefix = (typeof DOC_PREFIXES)[number]
