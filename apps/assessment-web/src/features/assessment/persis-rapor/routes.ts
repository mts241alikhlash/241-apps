import type { RouteRecordRaw } from 'vue-router'

export const persisRaporRoutes: RouteRecordRaw[] = [
  {
    path: '/pengaturan/rapor-persis',
    name: 'persis-rapor-settings',
    component: () => import('./views/PersisRaporSettingsView.vue'),
    meta: {
      requiresAuth: true,
      requiredPermission: 'report-cards.update',
      title: 'Pengaturan Rapor Persis',
      breadcrumbs: [
        { title: 'Pengaturan', href: '#' },
        { title: 'Rapor Persis' },
      ],
    },
  },
]
