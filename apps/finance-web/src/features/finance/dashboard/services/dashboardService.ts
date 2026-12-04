import { dashboardApi } from '../api/dashboardApi'
import type { DashboardResponse } from '../../shared/types'

export const dashboardService = {
  getDashboard: (query?: {
    year?: number
    months?: number
  }): Promise<DashboardResponse> => dashboardApi.getDashboard(query),
}
