import type { components } from '@mts241alikhlash/correspondence-api'
import type { PaginationMeta } from '@mts241alikhlash/web-shared/types/api'
import {
  correspondenceClient,
  unwrap,
  unwrapBlob,
  unwrapPage,
} from '@/shared/api/clients'

export type OutgoingLetterMode =
  'COMPOSED' | 'EXTERNAL_UPLOAD' | 'RESERVED_ONLY'
export type OutgoingLetterStatus = 'DRAFT' | 'RESERVED' | 'ISSUED' | 'VOID'
export type OutgoingLetterSortField =
  'letterDate' | 'letterNumber' | 'createdAt'
export type SnapshotAssetSlot = 'logo' | 'stamp' | 'basmalah' | 'signature'

export type OutgoingLetter = components['schemas']['OutgoingLetterResponseDto']
export type OutgoingLetterPaginationMeta =
  components['schemas']['OutgoingLetterPaginationMetaDto']
export type LetterheadSnapshot = components['schemas']['LetterheadSnapshotDto']
export type SignerSnapshot = components['schemas']['SignerSnapshotDto']
export type CreateOutgoingLetterPayload =
  components['schemas']['CreateOutgoingLetterRequestDto']
export type ReserveOutgoingLetterPayload =
  components['schemas']['ReserveOutgoingLetterRequestDto']
export type UpdateOutgoingLetterPayload =
  components['schemas']['UpdateOutgoingLetterRequestDto']
export type VoidOutgoingLetterPayload =
  components['schemas']['VoidOutgoingLetterRequestDto']

export type LookupContext = components['schemas']['LookupContextResponseDto']
export type StudentLookupItem = components['schemas']['StudentLookupItemDto']
export type EmployeeLookupItem = components['schemas']['EmployeeLookupItemDto']
export type LookupMeta = components['schemas']['LookupMetaDto']

export interface ListOutgoingLettersQuery {
  page?: number
  limit?: number
  year?: number
  categoryId?: string
  status?: OutgoingLetterStatus
  search?: string
  sortBy?: OutgoingLetterSortField
  sortOrder?: 'asc' | 'desc'
}

export interface LookupListResult<T> {
  items: T[]
  degraded: boolean
}

const passThrough = (body: unknown) => body as never

export const outgoingApi = {
  list: (query?: ListOutgoingLettersQuery) =>
    unwrapPage<OutgoingLetter, OutgoingLetterPaginationMeta>(
      correspondenceClient.GET('/correspondence/outgoing-letters', {
        params: { query },
      }),
    ),

  getById: (id: string) =>
    unwrap(
      correspondenceClient.GET('/correspondence/outgoing-letters/{id}', {
        params: { path: { id } },
      }),
    ),

  create: (body: CreateOutgoingLetterPayload) =>
    unwrap(
      correspondenceClient.POST('/correspondence/outgoing-letters', { body }),
    ),

  reserve: (body: ReserveOutgoingLetterPayload) =>
    unwrap(
      correspondenceClient.POST('/correspondence/outgoing-letters/reserve', {
        body,
      }),
    ),

  update: (id: string, body: UpdateOutgoingLetterPayload) =>
    unwrap(
      correspondenceClient.PATCH('/correspondence/outgoing-letters/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  issue: (id: string) =>
    unwrap(
      correspondenceClient.POST('/correspondence/outgoing-letters/{id}/issue', {
        params: { path: { id } },
      }),
    ),

  voidLetter: (id: string, body: VoidOutgoingLetterPayload) =>
    unwrap(
      correspondenceClient.POST('/correspondence/outgoing-letters/{id}/void', {
        params: { path: { id } },
        body,
      }),
    ),

  duplicate: (id: string) =>
    unwrap(
      correspondenceClient.POST(
        '/correspondence/outgoing-letters/{id}/duplicate',
        {
          params: { path: { id } },
        },
      ),
    ),

  remove: (id: string) =>
    unwrap<void>(
      correspondenceClient.DELETE('/correspondence/outgoing-letters/{id}', {
        params: { path: { id } },
      }),
    ),

  uploadArchiveFile: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return unwrap(
      correspondenceClient.POST(
        '/correspondence/outgoing-letters/{id}/archive-file',
        {
          params: { path: { id } },
          body: form as never,
          bodySerializer: passThrough,
        },
      ),
    )
  },

  downloadArchiveFile: (id: string) =>
    unwrapBlob(
      correspondenceClient.GET(
        '/correspondence/outgoing-letters/{id}/archive-file',
        {
          params: { path: { id } },
          parseAs: 'blob',
        },
      ),
    ),

  downloadSnapshotAsset: (id: string, slot: SnapshotAssetSlot) =>
    unwrapBlob(
      correspondenceClient.GET(
        '/correspondence/outgoing-letters/{id}/snapshot-asset/{slot}',
        {
          params: { path: { id, slot } },
          parseAs: 'blob',
        },
      ),
    ),

  getContext: () =>
    unwrap(correspondenceClient.GET('/correspondence/lookups/context')),

  searchStudents: async (query?: {
    search?: string
    limit?: number
  }): Promise<LookupListResult<StudentLookupItem>> => {
    const result = await unwrapPage<
      StudentLookupItem,
      LookupMeta & Partial<PaginationMeta>
    >(
      correspondenceClient.GET('/correspondence/lookups/students', {
        params: { query },
      }),
    )
    return {
      items: result.data,
      degraded: Boolean(result.meta.degraded),
    }
  },

  searchEmployees: async (query?: {
    search?: string
    limit?: number
  }): Promise<LookupListResult<EmployeeLookupItem>> => {
    const result = await unwrapPage<
      EmployeeLookupItem,
      LookupMeta & Partial<PaginationMeta>
    >(
      correspondenceClient.GET('/correspondence/lookups/employees', {
        params: { query },
      }),
    )
    return {
      items: result.data,
      degraded: Boolean(result.meta.degraded),
    }
  },
}
