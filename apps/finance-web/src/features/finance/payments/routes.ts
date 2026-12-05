import type { RouteRecordRaw } from 'vue-router'

export const paymentsRoutes: RouteRecordRaw[] = [
  {
    path: 'payments',
    name: 'finance-payments',
    component: () => import('./views/PaymentsView.vue'),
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
]
