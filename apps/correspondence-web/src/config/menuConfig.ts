import { LayoutDashboard } from '@lucide/vue'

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
]
