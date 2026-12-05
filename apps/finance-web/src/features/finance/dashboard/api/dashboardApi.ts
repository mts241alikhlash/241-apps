import { unwrap } from '@mts241alikhlash/web-shared/utils/service-client'
import { financeClient } from '@/shared/api/clients'

export const dashboardApi = {
  getDashboard: (query?: { year?: number; months?: number }) =>
    unwrap(financeClient.GET('/finance-dashboard', { params: { query } })),
}
