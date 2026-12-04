export const TRANSFER_SORT_KEYS = [
  'transferDate',
  'documentNumber',
  'amount',
  'createdAt',
] as const
export type TransferSortKey = (typeof TRANSFER_SORT_KEYS)[number]

export const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]
