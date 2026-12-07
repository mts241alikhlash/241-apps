import { FileText, LayoutDashboard, Settings } from '@lucide/vue'

export type {
  SubMenuItem,
  MenuItem,
  MenuSection,
} from '@mts241alikhlash/web-shared/types/menu.types'
import type { MenuSection } from '@mts241alikhlash/web-shared/types/menu.types'

export const menuSections: MenuSection[] = [
  {
    key: 'overview',
    label: 'menu.section.overview',
    items: [
      {
        key: 'dashboard',
        title: 'menu.dashboard',
        url: '/',
        icon: LayoutDashboard,
        requiredAnyPermission: [
          'correspondence-letters.read',
          'correspondence-incoming.read',
          'correspondence-dispositions.read',
          'correspondence-dispositions.read-own',
        ],
      },
    ],
  },
  {
    key: 'settings',
    label: 'menu.section.settings',
    items: [
      {
        key: 'templates',
        title: 'menu.templates',
        url: '/templates',
        icon: FileText,
        requiredPermission: 'correspondence-categories.read',
      },
      {
        key: 'settings',
        title: 'menu.settings',
        url: '/settings',
        icon: Settings,
        requiredPermission: 'correspondence-settings.read',
      },
    ],
  },
]
