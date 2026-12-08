import {
  ClipboardList,
  FileText,
  Inbox,
  LayoutDashboard,
  Send,
  Settings,
} from '@lucide/vue'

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
        ],
      },
    ],
  },
  {
    key: 'correspondence',
    label: 'menu.section.correspondence',
    items: [
      {
        key: 'outgoing',
        title: 'menu.outgoing',
        url: '/outgoing',
        icon: Send,
        requiredPermission: 'correspondence-letters.read',
      },
      {
        key: 'incoming',
        title: 'menu.incoming',
        url: '/incoming',
        icon: Inbox,
        requiredPermission: 'correspondence-incoming.read',
      },
    ],
  },
  {
    key: 'disposition',
    label: 'menu.section.disposition',
    items: [
      {
        key: 'my-dispositions',
        title: 'menu.myDispositions',
        url: '/my-dispositions',
        icon: ClipboardList,
        requiredPermission: 'correspondence-dispositions.read-own',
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
