import type { RouteRecordRaw } from 'vue-router'

export const extracurricularRoutes: RouteRecordRaw[] = [
  {
    path: '/ekstrakurikuler/nilai',
    name: 'extracurricular-scores',
    component: () => import('./views/ExtracurricularScoreView.vue'),
    meta: {
      requiresAuth: true,
      requiredPermission: 'extracurricular-scores.read',
      title: 'Nilai Ekstrakurikuler',
      breadcrumbs: [{ title: 'Nilai Ekstrakurikuler' }],
    },
  },
]
