import type { components } from '@mts241alikhlash/finance-api'
import type { VNodeChild } from 'vue'

export interface TableColumnMeta<TData extends object> {
  align?: 'left' | 'center' | 'right'
  truncate?: boolean
  fixed?: boolean
  sortable?: boolean
  sortKind?: 'grade'
  strong?: boolean
  mobile?: 'hide' | 'title'
  mobileLabel?: string
  mobileValue?: (row: TData) => string | number | null | undefined
  sortValue?: (row: TData) => string | number | null | undefined
  title?: (row: TData) => string | null | undefined
}

export interface TableColumn<TData extends object> {
  id?: string
  accessorKey?: Extract<keyof TData, string>
  accessorFn?: (row: TData) => string | number | boolean | null | undefined
  header: string
  enableSorting?: boolean
  meta?: TableColumnMeta<TData>
  cell?: (context: { row: { original: TData } }) => VNodeChild
}

export type DashboardResponse = components['schemas']['DashboardResponseDto']
export type DashboardCashAccount =
  components['schemas']['DashboardCashAccountDto']
export type DashboardFund = components['schemas']['DashboardFundDto']
export type DashboardMonthlyPoint =
  components['schemas']['DashboardMonthlyPointDto']

export type FundItem = components['schemas']['FundResponseDto']
export type CreateFundPayload = components['schemas']['CreateFundRequestDto']
export type UpdateFundPayload = components['schemas']['UpdateFundRequestDto']

export type TransactionCategoryItem =
  components['schemas']['TransactionCategoryResponseDto']
export type CreateCategoryPayload =
  components['schemas']['CreateTransactionCategoryRequestDto']
export type UpdateCategoryPayload =
  components['schemas']['UpdateTransactionCategoryRequestDto']

export type AccountItem = components['schemas']['AccountResponseDto']
export type CreateAccountPayload =
  components['schemas']['CreateAccountRequestDto']
export type UpdateAccountPayload =
  components['schemas']['UpdateAccountRequestDto']

export type CashAccountItem = components['schemas']['CashAccountResponseDto']
export type CreateCashAccountPayload =
  components['schemas']['CreateCashAccountRequestDto']
export type UpdateCashAccountPayload =
  components['schemas']['UpdateCashAccountRequestDto']

export type FiscalPeriodItem = components['schemas']['FiscalPeriodResponseDto']
export type ReopenPeriodPayload =
  components['schemas']['ReopenFiscalPeriodRequestDto']

export type PostOpeningBalancePayload =
  components['schemas']['PostOpeningBalanceRequestDto']
export type OpeningBalanceLinePayload =
  components['schemas']['OpeningBalanceLineRequestDto']
export type JournalEntryItem = components['schemas']['JournalEntryResponseDto']
