import {
  unwrap,
  unwrapBlob,
  unwrapPage,
} from '@mts241alikhlash/web-shared/utils/service-client'
import { financeClient } from '@/shared/api/clients'
import type {
  CreatePaymentPayload,
  ListPaymentsQuery,
  VoidPaymentPayload,
} from '../../shared/types'

const passThrough = (body: unknown) => body as never

export const paymentsApi = {
  list: (query?: ListPaymentsQuery) =>
    unwrapPage(financeClient.GET('/finance-payments', { params: { query } })),

  getById: (id: string) =>
    unwrap(
      financeClient.GET('/finance-payments/{id}', {
        params: { path: { id } },
      }),
    ),

  getReceipt: (id: string) =>
    unwrap(
      financeClient.GET('/finance-payments/{id}/receipt', {
        params: { path: { id } },
      }),
    ),

  create: (body: CreatePaymentPayload) =>
    unwrap(financeClient.POST('/finance-payments', { body })),

  void: (id: string, body: VoidPaymentPayload) =>
    unwrap(
      financeClient.POST('/finance-payments/{id}/void', {
        params: { path: { id } },
        body,
      }),
    ),

  uploadProof: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return unwrap(
      financeClient.PUT('/finance-payments/{id}/proof', {
        params: { path: { id } },
        body: form as never,
        bodySerializer: passThrough,
      }),
    )
  },

  downloadProof: (id: string) =>
    unwrapBlob(
      financeClient.GET('/finance-payments/{id}/proof', {
        params: { path: { id } },
        parseAs: 'blob',
      }),
    ),
}
