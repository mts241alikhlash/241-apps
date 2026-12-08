import { createApiClient, type paths } from '@mts241alikhlash/portal-api'
import {
  createServiceClient,
  toFormData,
  unwrap,
  unwrapBlob,
} from '@mts241alikhlash/web-shared/utils/service-client'
import type {
  AdminSchoolProfileResponse,
  PortalFileResponse,
  SaveSchoolProfileDraftPayload,
} from '../types'

const portalClient = createServiceClient<paths>(createApiClient)

export const schoolProfileAdminApi = {
  getProfile: (): Promise<AdminSchoolProfileResponse> =>
    unwrap(portalClient.GET('/portal/school-profile')),

  saveDraft: (
    body: SaveSchoolProfileDraftPayload,
  ): Promise<AdminSchoolProfileResponse> =>
    unwrap(portalClient.PUT('/portal/school-profile/draft', { body })),

  publish: (): Promise<AdminSchoolProfileResponse> =>
    unwrap(portalClient.POST('/portal/school-profile/publish')),

  discard: (): Promise<AdminSchoolProfileResponse> =>
    unwrap(portalClient.POST('/portal/school-profile/discard')),

  uploadImage: (file: File): Promise<PortalFileResponse> => {
    return unwrap(
      portalClient.POST('/portal/school-profile/images', {
        body: { file },
        bodySerializer: toFormData,
      }),
    )
  },

  fetchMediaBlob: (fileId: string): Promise<Blob> =>
    unwrapBlob(
      portalClient.GET('/portal/school-profile/media/{fileId}', {
        params: { path: { fileId } },
        parseAs: 'blob',
      }),
    ),
}
