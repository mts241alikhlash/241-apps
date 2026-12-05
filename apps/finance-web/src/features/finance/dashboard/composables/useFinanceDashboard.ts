import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { dashboardService } from '../services/dashboardService'

export function useFinanceDashboard() {
  const { hasPermission } = useAuthSession()

  const canViewApprovals = computed(() =>
    hasPermission('finance-transactions.approve'),
  )
  const canViewBudgets = computed(() => hasPermission('finance-budgets.read'))

  const query = useQuery({
    queryKey: ['finance', 'dashboard'],
    queryFn: () => dashboardService.getDashboard({ months: 12 }),
  })

  return {
    canViewApprovals,
    canViewBudgets,
    dashboard: query.data,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  }
}
