import { correspondenceClient, unwrap, unwrapBlob } from '@/shared/api/clients'

export const dashboardApi = {
  getSummary: (year?: number) =>
    unwrap(
      correspondenceClient.GET('/correspondence/dashboard', {
        params: { query: year !== undefined ? { year } : undefined },
      }),
    ),
  getContext: () =>
    unwrap(correspondenceClient.GET('/correspondence/lookups/context')),
  getSetting: () =>
    unwrap(correspondenceClient.GET('/correspondence/settings')),
  downloadLogoAsset: () =>
    unwrapBlob(
      correspondenceClient.GET('/correspondence/settings/assets/{slot}', {
        params: { path: { slot: 'logo' } },
        parseAs: 'blob',
      }),
    ),
}
