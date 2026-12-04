import { createApiClient as createFinanceClient } from '@mts241alikhlash/finance-api'
import type { paths as FinancePaths } from '@mts241alikhlash/finance-api'
import { createApiClient as createIdentityClient } from '@mts241alikhlash/identity-api'
import type { paths as IdentityPaths } from '@mts241alikhlash/identity-api'
import { createServiceClient } from '@mts241alikhlash/web-shared/utils/service-client'

export const financeClient =
  createServiceClient<FinancePaths>(createFinanceClient)
export const identityClient =
  createServiceClient<IdentityPaths>(createIdentityClient)
