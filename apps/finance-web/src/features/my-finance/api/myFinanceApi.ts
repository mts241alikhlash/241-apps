import {
  unwrap,
  unwrapBlob,
  unwrapPage,
} from '@mts241alikhlash/web-shared/utils/service-client'
import { financeClient } from '@/shared/api/clients'
import type {
  ListMeTransferConfirmationsQuery,
  MeBillsQuery,
  MePaymentsQuery,
  MeSavingsMeta,
  MeSavingsQuery,
  StudentSavingsTransactionItem,
} from '@/features/finance/shared/types'

const passThrough = (body: unknown) => body as never

export interface CreateMeTransferConfirmationPayload {
  targetCashAccountId: string
  transferDate: string
  items: { billId: string; billItemId: string; amount: number }[]
  note?: string | null
  file: File
}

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

  listBankAccounts: () =>
    unwrap(financeClient.GET('/me/finance/bank-accounts')),

  listTransferConfirmations: (query?: ListMeTransferConfirmationsQuery) =>
    unwrapPage(
      financeClient.GET('/me/finance/transfer-confirmations', {
        params: { query },
      }),
    ),

  createTransferConfirmation: (
    payload: CreateMeTransferConfirmationPayload,
  ) => {
    const form = new FormData()
    form.append('targetCashAccountId', payload.targetCashAccountId)
    form.append('transferDate', payload.transferDate)
    form.append('items', JSON.stringify(payload.items))
    if (payload.note?.trim()) {
      form.append('note', payload.note.trim())
    }
    form.append('file', payload.file)
    return unwrap(
      financeClient.POST('/me/finance/transfer-confirmations', {
        body: form as never,
        bodySerializer: passThrough,
      }),
    )
  },

  downloadTransferConfirmationProof: (id: string) =>
    unwrapBlob(
      financeClient.GET('/me/finance/transfer-confirmations/{id}/proof', {
        params: { path: { id } },
        parseAs: 'blob',
      }),
    ),
}
