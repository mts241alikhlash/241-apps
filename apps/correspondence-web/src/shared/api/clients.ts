import { createApiClient as createCorrespondenceClient } from '@mts241alikhlash/correspondence-api'
import type { paths as CorrespondencePaths } from '@mts241alikhlash/correspondence-api'
import { createApiClient as createIdentityClient } from '@mts241alikhlash/identity-api'
import type { paths as IdentityPaths } from '@mts241alikhlash/identity-api'
import {
  createServiceClient,
  toFormData,
  unwrap,
  unwrapBlob,
  unwrapPage,
} from '@mts241alikhlash/web-shared/utils/service-client'

export const correspondenceClient = createServiceClient<CorrespondencePaths>(
  createCorrespondenceClient,
)
export const identityClient =
  createServiceClient<IdentityPaths>(createIdentityClient)

export { toFormData, unwrap, unwrapBlob, unwrapPage }
