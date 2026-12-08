import { unwrap } from '@mts241alikhlash/web-shared/utils/service-client'
import { financeClient } from '@/shared/api/clients'
import type { DashboardQuery } from '../../shared/types'

export const dashboardApi = {
  getDashboard: (query?: DashboardQuery) =>
    unwrap(financeClient.GET('/finance-dashboard', { params: { query } })),
}
