import type { RouteRecordRaw } from 'vue-router'

export const reportsRoutes: RouteRecordRaw[] = [
  {
    path: 'reports/cashbook',
    name: 'finance-report-cashbook',
    component: () => import('./views/CashbookReportView.vue'),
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
    component: () => import('./views/FundCashbookReportView.vue'),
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
    path: 'reports/accounting',
    name: 'finance-report-accounting',
    component: () => import('./views/AccountingReportsView.vue'),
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
]
