import type { components } from '@mts241alikhlash/correspondence-api'
import {
  correspondenceClient,
  toFormData,
  unwrap,
  unwrapBlob,
} from '@/shared/api/clients'

export type SettingAssetSlot = 'logo' | 'stamp' | 'basmalah'
export type CorrespondenceSetting =
  components['schemas']['CorrespondenceSettingResponseDto']
export type UpdateSettingPayload =
  components['schemas']['UpdateSettingRequestDto']
export type CorrespondenceSigner =
  components['schemas']['CorrespondenceSignerResponseDto']
export type CreateSignerPayload =
  components['schemas']['CreateSignerRequestDto']
export type UpdateSignerPayload =
  components['schemas']['UpdateSignerRequestDto']

export const settingsApi = {
  getSetting: () =>
    unwrap(correspondenceClient.GET('/correspondence/settings')),

  updateSetting: (body: UpdateSettingPayload) =>
    unwrap(correspondenceClient.PUT('/correspondence/settings', { body })),

  downloadAsset: (slot: SettingAssetSlot) =>
    unwrapBlob(
      correspondenceClient.GET('/correspondence/settings/assets/{slot}', {
        params: { path: { slot } },
        parseAs: 'blob',
      }),
    ),

  uploadAsset: (slot: SettingAssetSlot, file: File) => {
    return unwrap(
      correspondenceClient.POST('/correspondence/settings/assets/{slot}', {
        params: { path: { slot } },
        body: { file },
        bodySerializer: toFormData,
      }),
    )
  },

  listSigners: (includeInactive = true) =>
    unwrap(
      correspondenceClient.GET('/correspondence/signers', {
        params: { query: { includeInactive } },
      }),
    ),

  createSigner: (body: CreateSignerPayload) =>
    unwrap(correspondenceClient.POST('/correspondence/signers', { body })),

  updateSigner: (id: string, body: UpdateSignerPayload) =>
    unwrap(
      correspondenceClient.PATCH('/correspondence/signers/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  deleteSigner: (id: string) =>
    unwrap<void>(
      correspondenceClient.DELETE('/correspondence/signers/{id}', {
        params: { path: { id } },
      }),
    ),

  downloadSignature: (id: string) =>
    unwrapBlob(
      correspondenceClient.GET('/correspondence/signers/{id}/signature', {
        params: { path: { id } },
        parseAs: 'blob',
      }),
    ),

  uploadSignature: (id: string, file: File) => {
    return unwrap(
      correspondenceClient.POST('/correspondence/signers/{id}/signature', {
        params: { path: { id } },
        body: { file },
        bodySerializer: toFormData,
      }),
    )
  },
}
