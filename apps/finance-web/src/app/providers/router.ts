import '@mts241alikhlash/web-shared/types/router'
import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import {
  authSessionService,
  ssoAuthRoutes,
  useAuthStore,
} from '@mts241alikhlash/platform/auth'
import { profileRoutes } from '@mts241alikhlash/platform/profile'
import { billsRoutes } from '@/features/finance/bills/routes'
import { dashboardRoutes } from '@/features/finance/dashboard/routes'
import { feeConfigsRoutes } from '@/features/finance/fee-configs/routes'
import { journalsRoutes } from '@/features/finance/journals/routes'
import { reportsRoutes } from '@/features/finance/reports/routes'
import { settingsRoutes } from '@/features/finance/settings/routes'
import { transactionsRoutes } from '@/features/finance/transactions/routes'
import { transfersRoutes } from '@/features/finance/transfers/routes'

export function landingPath(permissions: readonly string[]): string {
  if (permissions.includes('finance-dashboards.read')) return '/'
  if (permissions.includes('finance-transactions.approve')) return '/approvals'
  if (permissions.includes('finance-transactions.create'))
    return '/transactions'
  if (
    permissions.includes('finance-bills.create') ||
    permissions.includes('finance-bills.adjust') ||
    permissions.includes('finance-bills.void')
  ) {
    return '/bills'
  }
  if (
    permissions.includes('finance-payments.create') ||
    permissions.includes('finance-payments.void')
  ) {
    return '/payments'
  }
  if (
    permissions.includes('finance-savings.transact') ||
    permissions.includes('finance-savings.void')
  ) {
    return '/savings'
  }
  if (permissions.includes('finance-reports.read')) return '/reports/cashbook'
  if (permissions.includes('finance-journals.manage')) return '/journals'
  if (permissions.includes('finance-funds.manage')) return '/settings/funds'
  if (permissions.includes('finance-accounts.manage'))
    return '/settings/accounts'
  if (permissions.includes('finance-fee-configs.manage')) return '/fee-configs'
  if (
    permissions.includes('finance-periods.close') ||
    permissions.includes('finance-periods.reopen')
  ) {
    return '/settings/periods'
  }
  if (
    permissions.includes('finance-bills.read-own') ||
    permissions.includes('finance-savings.read-own')
  ) {
    return '/my-finance'
  }
  return '/profile'
}

export const appLayout = () => import('@/layouts/AppLayout.vue')
const stage2Placeholder = () => import('@/layouts/Stage2PlaceholderView.vue')

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: appLayout,
    children: [
      ...dashboardRoutes,
      ...transactionsRoutes,
      ...transfersRoutes,
      ...billsRoutes,
      {
        path: 'payments',
        name: 'finance-payments',
        component: stage2Placeholder,
        meta: {
          requiresAuth: true,
          requiredAnyPermission: [
            'finance-payments.create',
            'finance-payments.void',
          ],
          title: 'Pembayaran Loket',
          breadcrumbs: [
            { title: 'Tagihan & Tabungan', href: '#' },
            { title: 'Pembayaran Loket' },
          ],
        },
      },
      {
        path: 'savings',
        name: 'finance-savings',
        component: stage2Placeholder,
        meta: {
          requiresAuth: true,
          requiredAnyPermission: [
            'finance-savings.transact',
            'finance-savings.void',
          ],
          title: 'Tabungan Santri',
          breadcrumbs: [
            { title: 'Tagihan & Tabungan', href: '#' },
            { title: 'Tabungan Santri' },
          ],
        },
      },
      {
        path: 'my-finance',
        name: 'finance-my-finance',
        component: stage2Placeholder,
        meta: {
          requiresAuth: true,
          requiredAnyPermission: [
            'finance-bills.read-own',
            'finance-savings.read-own',
          ],
          title: 'Keuangan Saya',
          breadcrumbs: [
            { title: 'Portal Santri', href: '#' },
            { title: 'Keuangan Saya' },
          ],
        },
      },
      ...journalsRoutes,
      ...reportsRoutes,
      ...settingsRoutes,
      ...feeConfigsRoutes,
      ...profileRoutes,
    ],
  },
  ...ssoAuthRoutes,
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/layouts/NotFoundPage.vue'),
    meta: { title: 'Halaman Tidak Ditemukan' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  const store = useAuthStore()
  if (!store.user) {
    const user = authSessionService.hydrateUser()
    if (user) {
      store.setUser(user)
    }
  }

  const hasSession = Boolean(store.user)

  if (to.meta.requiresAuth && !hasSession) {
    return { name: 'login' }
  }

  if (to.meta.guestOnly && hasSession) {
    return { path: landingPath(store.user?.permissions ?? []) }
  }

  const requiredPermission = to.meta.requiredPermission
  const requiredAnyPermission = to.meta.requiredAnyPermission
  if (requiredPermission || requiredAnyPermission?.length) {
    const user = store.user
    if (!user) return { name: 'login' }
    const userPermissions = user.permissions ?? []

    const allowed = requiredPermission
      ? userPermissions.includes(requiredPermission)
      : (requiredAnyPermission ?? []).some((code) =>
          userPermissions.includes(code),
        )

    if (!allowed) {
      const target = landingPath(userPermissions)
      return target === to.path ? { path: '/profile' } : { path: target }
    }
  }

  return true
})

router.afterEach((to) => {
  const title = to.meta.title
  if (typeof title === 'string') document.title = title
})

export default router
