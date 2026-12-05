import {
  unwrap,
  unwrapPage,
} from '@mts241alikhlash/web-shared/utils/service-client'
import { financeClient } from '@/shared/api/clients'
import type {
  MeBillsQuery,
  MePaymentsQuery,
  MeSavingsMeta,
  MeSavingsQuery,
  StudentSavingsTransactionItem,
} from '@/features/finance/shared/types'

export const myFinanceApi = {
  getSummary: () => unwrap(financeClient.GET('/me/finance/summary')),

  listBills: (query?: MeBillsQuery) =>
    unwrapPage(financeClient.GET('/me/finance/bills', { params: { query } })),

  listPayments: (query?: MePaymentsQuery) =>
    unwrapPage(
      financeClient.GET('/me/finance/payments', { params: { query } }),
    ),

  getPaymentReceipt: (id: string) =>
    unwrap(
      financeClient.GET('/me/finance/payments/{id}/receipt', {
        params: { path: { id } },
      }),
    ),

  getSavings: (query?: MeSavingsQuery) =>
    unwrapPage<StudentSavingsTransactionItem, MeSavingsMeta>(
      financeClient.GET('/me/finance/savings', { params: { query } }),
    ),
}
