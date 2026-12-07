import type { components } from '@mts241alikhlash/correspondence-api'
import {
  correspondenceClient,
  unwrap,
  unwrapBlob,
  unwrapPage,
} from '@/shared/api/clients'

export type IncomingLetter = components['schemas']['IncomingLetterResponseDto']
export type IncomingLetterPaginationMeta =
  components['schemas']['IncomingLetterPaginationMetaDto']
export type IncomingLetterDisposition =
  components['schemas']['IncomingLetterDispositionDto']
export type DispositionResponse =
  components['schemas']['DispositionResponseDto']
export type CreateIncomingLetterPayload =
  components['schemas']['CreateIncomingLetterRequestDto']
export type UpdateIncomingLetterPayload =
  components['schemas']['UpdateIncomingLetterRequestDto']
export type CreateDispositionPayload =
  components['schemas']['CreateDispositionRequestDto']
export type UpdateDispositionPayload =
  components['schemas']['UpdateDispositionRequestDto']

export type IncomingLetterUrgency = IncomingLetter['urgency']
export type DispositionStatus = IncomingLetterDisposition['status']
export type DispositionStatusFilter = 'NONE' | DispositionStatus
export type IncomingLetterSortField =
  'receivedDate' | 'letterDate' | 'agendaNumber' | 'createdAt'

export interface ListIncomingLettersQuery {
  page?: number
  limit?: number
  year?: number
  urgency?: IncomingLetterUrgency
  dispositionStatus?: DispositionStatusFilter
  search?: string
  sortBy?: IncomingLetterSortField
  sortOrder?: 'asc' | 'desc'
}

const passThrough = (body: unknown) => body as never

export const incomingApi = {
  list: (query?: ListIncomingLettersQuery) =>
    unwrapPage<IncomingLetter, IncomingLetterPaginationMeta>(
      correspondenceClient.GET('/correspondence/incoming-letters', {
        params: { query },
      }),
    ),

  getById: (id: string) =>
    unwrap(
      correspondenceClient.GET('/correspondence/incoming-letters/{id}', {
        params: { path: { id } },
      }),
    ),

  create: (body: CreateIncomingLetterPayload) =>
    unwrap(
      correspondenceClient.POST('/correspondence/incoming-letters', { body }),
    ),

  update: (id: string, body: UpdateIncomingLetterPayload) =>
    unwrap(
      correspondenceClient.PATCH('/correspondence/incoming-letters/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  remove: (id: string) =>
    unwrap<void>(
      correspondenceClient.DELETE('/correspondence/incoming-letters/{id}', {
        params: { path: { id } },
      }),
    ),

  uploadFile: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return unwrap(
      correspondenceClient.POST('/correspondence/incoming-letters/{id}/file', {
        params: { path: { id } },
        body: form as never,
        bodySerializer: passThrough,
      }),
    )
  },

  downloadFile: (id: string) =>
    unwrapBlob(
      correspondenceClient.GET('/correspondence/incoming-letters/{id}/file', {
        params: { path: { id } },
        parseAs: 'blob',
      }),
    ),

  createDisposition: (
    incomingLetterId: string,
    body: CreateDispositionPayload,
  ) =>
    unwrap(
      correspondenceClient.POST(
        '/correspondence/incoming-letters/{id}/dispositions',
        {
          params: { path: { id: incomingLetterId } },
          body,
        },
      ),
    ),

  updateDisposition: (id: string, body: UpdateDispositionPayload) =>
    unwrap(
      correspondenceClient.PATCH('/correspondence/dispositions/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  removeDisposition: (id: string) =>
    unwrap<void>(
      correspondenceClient.DELETE('/correspondence/dispositions/{id}', {
        params: { path: { id } },
      }),
    ),
}
