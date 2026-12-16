import type { RouteRecordRaw } from 'vue-router'

export const teachingRoutes: RouteRecordRaw[] = [
  {
    path: '/teaching',
    name: 'teaching-directory',
    component: () => import('./views/TeachingDirectoryView.vue'),
    meta: {
      requiresAuth: true,
      title: 'Daftar Kelas Mengajar',
      requiredPermission: 'teaching-assignments.read',
      breadcrumbs: [
        { title: 'Penilaian', href: '#' },
        { title: 'Daftar Kelas Mengajar', href: '/teaching' },
      ],
    },
  },
  {
    path: '/teaching/:teachingAssignmentId',
    name: 'teaching-class',
    component: () => import('./views/TeachingClassView.vue'),
    meta: {
      requiresAuth: true,
      title: 'Kelas Mengajar',
      requiredPermission: 'assessment-items.read',
      breadcrumbs: [
        { title: 'Penilaian', href: '#' },
        { title: 'Kelas Mengajar' },
      ],
    },
  },
]
