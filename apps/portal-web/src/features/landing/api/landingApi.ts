import { createApiClient, type paths } from '@mts241alikhlash/portal-api'
import {
  createServiceClient,
  unwrap,
} from '@mts241alikhlash/web-shared/utils/service-client'
import type {
  LandingHomepageResponse,
  PublicNavItem,
  PublicSchoolProfile,
  PublicSearchResult,
} from '../types'

const portalClient = createServiceClient<paths>(createApiClient)

export const landingApi = {
  getSchoolProfile: (): Promise<PublicSchoolProfile> =>
    unwrap(portalClient.GET('/portal/public/school-profile')),

  search: (q: string): Promise<PublicSearchResult> =>
    unwrap(
      portalClient.GET('/portal/public/search', {
        params: { query: { q } },
      }),
    ),

  getHomepage: async (): Promise<LandingHomepageResponse> => {
    const response = await unwrap(portalClient.GET('/portal/public/homepage'))
    return response as unknown as LandingHomepageResponse
  },

  getNavigation: (): Promise<PublicNavItem[]> =>
    unwrap(portalClient.GET('/portal/public/navigation')),
}
