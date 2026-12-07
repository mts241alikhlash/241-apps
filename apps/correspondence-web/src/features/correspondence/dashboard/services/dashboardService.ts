import type { components } from '@mts241alikhlash/correspondence-api'
import { dashboardApi } from '../api/dashboardApi'

export type DashboardSummary =
  components['schemas']['DashboardSummaryResponseDto']
export type LookupContext = components['schemas']['LookupContextResponseDto']

export const dashboardService = {
  getSummary: (year?: number): Promise<DashboardSummary> =>
    dashboardApi.getSummary(year),
  getContext: (): Promise<LookupContext> => dashboardApi.getContext(),
  getLogoPreviewBlob: async (): Promise<Blob | null> => {
    try {
      const setting = await dashboardApi.getSetting()
      if (!setting.logoStorageKey) return null
      return await dashboardApi.downloadLogoAsset()
    } catch {
      return null
    }
  },
}
