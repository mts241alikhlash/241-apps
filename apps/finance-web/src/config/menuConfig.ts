import {
  ArrowLeftRight,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  NotebookPen,
  Scale,
  Tags,
  Wallet,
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
        requiredPermission: 'finance-dashboards.read',
      },
    ],
  },
  {
    key: 'cash',
    label: 'menu.section.cash',
    items: [
      {
        key: 'transactions',
        title: 'menu.transactions',
        url: '/transactions',
        icon: Wallet,
        requiredAnyPermission: [
          'finance-transactions.create',
          'finance-transactions.approve',
        ],
      },
      {
        key: 'transfers',
        title: 'menu.transfers',
        url: '/transfers',
        icon: ArrowLeftRight,
        requiredAnyPermission: [
          'finance-transactions.create',
          'finance-transactions.approve',
          'finance-fund-transfers.manage',
        ],
      },
      {
        key: 'approvals',
        title: 'menu.approvals',
        url: '/approvals',
        icon: ClipboardCheck,
        requiredPermission: 'finance-transactions.approve',
      },
    ],
  },
  {
    key: 'accounting',
    label: 'menu.section.accounting',
    items: [
      {
        key: 'cashbook',
        title: 'menu.cashbook',
        url: '/reports/cashbook',
        icon: BookOpen,
        requiredPermission: 'finance-reports.read',
      },
      {
        key: 'fund-cashbook',
        title: 'menu.fundCashbook',
        url: '/reports/fund-cashbook',
        icon: FolderKanban,
        requiredPermission: 'finance-reports.read',
      },
      {
        key: 'journals',
        title: 'menu.journals',
        url: '/journals',
        icon: NotebookPen,
        requiredPermission: 'finance-journals.manage',
      },
      {
        key: 'accounting-reports',
        title: 'menu.accountingReports',
        url: '/reports/accounting',
        icon: Scale,
        requiredPermission: 'finance-reports.read',
      },
    ],
  },
  {
    key: 'settings',
    label: 'menu.section.settings',
    items: [
      {
        key: 'funds',
        title: 'menu.funds',
        url: '/settings/funds',
        icon: Tags,
        requiredPermission: 'finance-funds.manage',
      },
      {
        key: 'accounts',
        title: 'menu.accounts',
        url: '/settings/accounts',
        icon: Landmark,
        requiredPermission: 'finance-accounts.manage',
      },
      {
        key: 'periods',
        title: 'menu.periods',
        url: '/settings/periods',
        icon: CalendarClock,
        requiredAnyPermission: [
          'finance-periods.close',
          'finance-periods.reopen',
          'finance-journals.manage',
        ],
      },
    ],
  },
]
