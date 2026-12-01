import type { RouteRecordRaw } from 'vue-router'

export const rdmRoutes: RouteRecordRaw[] = [
  {
    path: '/settings/rdm',
    name: 'rdm-settings',
    component: () => import('./views/RdmSettingView.vue'),
    meta: {
      title: 'Pengaturan Ekspor Nilai',
      requiresAuth: true,
      requiredPermission: 'assessment-settings.read',
      breadcrumbs: [
        { title: 'Pengaturan', href: '#' },
        { title: 'Ekspor Nilai' },
      ],
    },
  },
  {
    path: '/penilaian-harian/ekspor-nilai',
    name: 'classwork-export',
    component: () => import('./views/ScoreExportView.vue'),
    meta: {
      title: 'Impor/Ekspor Nilai',
      exportKind: 'sumatif',
      breadcrumbs: [
        { title: 'Penilaian Harian', href: '#' },
        { title: 'Impor/Ekspor Nilai' },
      ],
      requiresAuth: true,
      requiredPermission: 'assessment-items.rdm',
    },
  },
  {
    path: '/ujian/ekspor-nilai',
    name: 'exam-export',
    component: () => import('./views/ScoreExportView.vue'),
    meta: {
      title: 'Ekspor Nilai SAS',
      exportKind: 'sas',
      breadcrumbs: [{ title: 'Ujian', href: '#' }, { title: 'Ekspor Nilai' }],
      requiresAuth: true,
      requiredPermission: 'assessment-items.rdm',
    },
  },
]
