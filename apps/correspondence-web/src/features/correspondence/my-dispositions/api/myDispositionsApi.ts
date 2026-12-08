import type { components } from '@mts241alikhlash/correspondence-api'
import {
  correspondenceClient,
  unwrap,
  unwrapBlob,
  unwrapPage,
} from '@/shared/api/clients'

export type MyDisposition = components['schemas']['MyDispositionResponseDto']
export type MyDispositionIncomingLetter =
  components['schemas']['MyDispositionIncomingLetterDto']
export type MyDispositionPaginationMeta =
  components['schemas']['DispositionPaginationMetaDto']
export type UpdateMyDispositionPayload =
  components['schemas']['UpdateMyDispositionRequestDto']

export type DispositionStatus = MyDisposition['status']
export type IncomingLetterUrgency = MyDispositionIncomingLetter['urgency']

export interface ListMyDispositionsQuery {
  page?: number
  limit?: number
  status?: DispositionStatus
  search?: string
}

export const myDispositionsApi = {
  list: (query?: ListMyDispositionsQuery) =>
    unwrapPage<MyDisposition, MyDispositionPaginationMeta>(
      correspondenceClient.GET('/correspondence/me/dispositions', {
        params: { query },
      }),
    ),

  getById: (id: string) =>
    unwrap(
      correspondenceClient.GET('/correspondence/me/dispositions/{id}', {
        params: { path: { id } },
      }),
    ),

  update: (id: string, body: UpdateMyDispositionPayload) =>
    unwrap(
      correspondenceClient.PATCH('/correspondence/me/dispositions/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  downloadIncomingFile: (id: string) =>
    unwrapBlob(
      correspondenceClient.GET(
        '/correspondence/me/dispositions/{id}/incoming-file',
        {
          params: { path: { id } },
          parseAs: 'blob',
        },
      ),
    ),
}
