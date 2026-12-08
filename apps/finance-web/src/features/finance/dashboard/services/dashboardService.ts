import { dashboardApi } from '../api/dashboardApi'
import type { DashboardQuery, DashboardResponse } from '../../shared/types'

export const dashboardService = {
  getDashboard: (query?: DashboardQuery): Promise<DashboardResponse> =>
    dashboardApi.getDashboard(query),
}
