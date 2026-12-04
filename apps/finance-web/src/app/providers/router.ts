import '@mts241alikhlash/web-shared/types/router'
import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import {
  authSessionService,
  ssoAuthRoutes,
  useAuthStore,
} from '@mts241alikhlash/platform/auth'
import { profileRoutes } from '@mts241alikhlash/platform/profile'

export function landingPath(permissions: readonly string[]): string {
  if (permissions.includes('finance-dashboards.read')) return '/'
  if (permissions.includes('finance-transactions.approve')) return '/approvals'
  if (permissions.includes('finance-transactions.create'))
    return '/transactions'
  if (permissions.includes('finance-reports.read')) return '/reports/cashbook'
  if (permissions.includes('finance-journals.manage')) return '/journals'
  if (permissions.includes('finance-funds.manage')) return '/settings/funds'
  if (permissions.includes('finance-accounts.manage'))
    return '/settings/accounts'
  if (
    permissions.includes('finance-periods.close') ||
    permissions.includes('finance-periods.reopen')
  ) {
    return '/settings/periods'
  }
  return '/profile'
}

export const appLayout = () => import('@/layouts/AppLayout.vue')
const placeholderView = () => import('@/layouts/RoutePlaceholderView.vue')

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: appLayout,
    children: [
      {
        path: '',
        name: 'finance-dashboard',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-dashboards.read',
          title: 'Dasbor Keuangan',
          breadcrumbs: [
            { title: 'Ringkasan', href: '#' },
            { title: 'Dasbor Keuangan' },
          ],
        },
      },
      {
        path: 'transactions',
        name: 'finance-transactions',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredAnyPermission: [
            'finance-transactions.create',
            'finance-transactions.approve',
          ],
          title: 'Kas Harian',
          breadcrumbs: [
            { title: 'Kas & Bank', href: '#' },
            { title: 'Kas Harian' },
          ],
        },
      },
      {
        path: 'transfers',
        name: 'finance-transfers',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredAnyPermission: [
            'finance-transactions.create',
            'finance-transactions.approve',
            'finance-fund-transfers.manage',
          ],
          title: 'Pindah Kas & Pos',
          breadcrumbs: [
            { title: 'Kas & Bank', href: '#' },
            { title: 'Pindah Kas & Pos' },
          ],
        },
      },
      {
        path: 'approvals',
        name: 'finance-approvals',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-transactions.approve',
          title: 'Persetujuan Keluar',
          breadcrumbs: [
            { title: 'Kas & Bank', href: '#' },
            { title: 'Persetujuan Keluar' },
          ],
        },
      },
      {
        path: 'reports/cashbook',
        name: 'finance-report-cashbook',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-reports.read',
          title: 'Buku Kas Umum',
          breadcrumbs: [
            { title: 'Akuntansi & Laporan', href: '#' },
            { title: 'Buku Kas Umum' },
          ],
        },
      },
      {
        path: 'reports/fund-cashbook',
        name: 'finance-report-fund-cashbook',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-reports.read',
          title: 'Buku Kas per Pos',
          breadcrumbs: [
            { title: 'Akuntansi & Laporan', href: '#' },
            { title: 'Buku Kas per Pos' },
          ],
        },
      },
      {
        path: 'journals',
        name: 'finance-journals',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-journals.manage',
          title: 'Jurnal & Penyesuaian',
          breadcrumbs: [
            { title: 'Akuntansi & Laporan', href: '#' },
            { title: 'Jurnal & Penyesuaian' },
          ],
        },
      },
      {
        path: 'reports/accounting',
        name: 'finance-report-accounting',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-reports.read',
          title: 'Buku Besar & Neraca',
          breadcrumbs: [
            { title: 'Akuntansi & Laporan', href: '#' },
            { title: 'Buku Besar & Neraca' },
          ],
        },
      },
      {
        path: 'settings/funds',
        name: 'finance-settings-funds',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-funds.manage',
          title: 'Pos & Kategori',
          breadcrumbs: [
            { title: 'Pengaturan', href: '#' },
            { title: 'Pos & Kategori' },
          ],
        },
      },
      {
        path: 'settings/accounts',
        name: 'finance-settings-accounts',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredPermission: 'finance-accounts.manage',
          title: 'Bagan Akun & Kas',
          breadcrumbs: [
            { title: 'Pengaturan', href: '#' },
            { title: 'Bagan Akun & Kas' },
          ],
        },
      },
      {
        path: 'settings/periods',
        name: 'finance-settings-periods',
        component: placeholderView,
        meta: {
          requiresAuth: true,
          requiredAnyPermission: [
            'finance-periods.close',
            'finance-periods.reopen',
            'finance-journals.manage',
          ],
          title: 'Periode & Saldo Awal',
          breadcrumbs: [
            { title: 'Pengaturan', href: '#' },
            { title: 'Periode & Saldo Awal' },
          ],
        },
      },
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
