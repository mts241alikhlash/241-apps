import type { components } from '@mts241alikhlash/exam-api'
import {
  toFormData,
  unwrap,
} from '@mts241alikhlash/web-shared/utils/service-client'
import { examClient } from '@/shared/api/clients'

type Schemas = components['schemas']

export type SebConfig = Schemas['SebConfigDto']
export type CheckSebResult = Schemas['CheckSebResponseDto']

export interface CreateSebConfigPayload {
  name: string
  configKey: string
  file: File
}

export const examSebApi = {
  list: () => unwrap(examClient.GET('/seb-configs')),

  create: (body: CreateSebConfigPayload) =>
    unwrap(
      examClient.POST('/seb-configs', { body, bodySerializer: toFormData }),
    ),

  generate: (body: Schemas['GenerateSebConfigDto']) =>
    unwrap(examClient.POST('/seb-configs/generate', { body })),

  update: (id: string, body: Schemas['UpdateSebConfigDto']) =>
    unwrap(
      examClient.PATCH('/seb-configs/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  remove: (id: string) =>
    unwrap(
      examClient.DELETE('/seb-configs/{id}', {
        params: { path: { id } },
      }),
    ),

  check: (body: Schemas['CheckSebRequestDto']): Promise<CheckSebResult> =>
    unwrap(examClient.POST('/seb-configs/check', { body })),
}

export const sebFileUrl = (id: string) => `/public/seb-configs/${id}/file`
