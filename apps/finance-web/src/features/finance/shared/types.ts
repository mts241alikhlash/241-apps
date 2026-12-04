import type { components, operations } from '@mts241alikhlash/finance-api'
import type { PaginationMeta } from '@mts241alikhlash/web-shared/types/api'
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
export type JournalLineItem = components['schemas']['JournalLineResponseDto']
export type PostManualJournalPayload =
  components['schemas']['PostManualJournalRequestDto']
export type JournalLinePayload = components['schemas']['JournalLineRequestDto']
export type ReverseJournalPayload =
  components['schemas']['ReverseJournalRequestDto']
export type ListJournalsQuery = NonNullable<
  operations['JournalController_list']['parameters']['query']
>

export type CashTransactionItem =
  components['schemas']['CashTransactionResponseDto']
export type CreateCashTransactionPayload =
  components['schemas']['CreateCashTransactionRequestDto']
export type UpdateCashTransactionPayload =
  components['schemas']['UpdateCashTransactionRequestDto']
export type ApproveCashTransactionPayload =
  components['schemas']['ApproveCashTransactionRequestDto']
export type RejectCashTransactionPayload =
  components['schemas']['RejectCashTransactionRequestDto']
export type VoidCashTransactionPayload =
  components['schemas']['VoidCashTransactionRequestDto']
export type ListCashTransactionsQuery = NonNullable<
  operations['CashTransactionController_list']['parameters']['query']
>

export type CashTransferItem = components['schemas']['CashTransferResponseDto']
export type CreateCashTransferPayload =
  components['schemas']['CreateCashTransferRequestDto']
export type FundTransferItem = components['schemas']['FundTransferResponseDto']
export type CreateFundTransferPayload =
  components['schemas']['CreateFundTransferRequestDto']
export type VoidTransferPayload =
  components['schemas']['VoidTransferRequestDto']
export type ListTransfersQuery = NonNullable<
  operations['CashTransferController_list']['parameters']['query']
>

export interface DateRangeValue {
  start: string
  end: string
}

export interface PaginatedResult<T> {
  data: T[]
  meta: PaginationMeta & { totalPages?: number }
}
