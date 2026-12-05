import {
  ArrowDownToLine,
  ArrowLeftRight,
  Banknote,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FileClock,
  FileSpreadsheet,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  NotebookPen,
  PieChart,
  PiggyBank,
  Receipt,
  Scale,
  SlidersHorizontal,
  Tags,
  Wallet,
  WalletCards,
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
    key: 'personal',
    label: 'menu.section.personal',
    items: [
      {
        key: 'my-finance',
        title: 'menu.myFinance',
        url: '/my-finance',
        icon: WalletCards,
        requiredAnyPermission: [
          'finance-bills.read-own',
          'finance-savings.read-own',
        ],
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
    key: 'billing',
    label: 'menu.section.billing',
    items: [
      {
        key: 'bills',
        title: 'menu.bills',
        url: '/bills',
        icon: Receipt,
        requiredAnyPermission: [
          'finance-bills.create',
          'finance-bills.adjust',
          'finance-bills.void',
        ],
      },
      {
        key: 'payments',
        title: 'menu.payments',
        url: '/payments',
        icon: Banknote,
        requiredAnyPermission: [
          'finance-payments.create',
          'finance-payments.void',
        ],
      },
      {
        key: 'savings',
        title: 'menu.savings',
        url: '/savings',
        icon: PiggyBank,
        requiredAnyPermission: [
          'finance-savings.transact',
          'finance-savings.void',
        ],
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
      {
        key: 'arrears-report',
        title: 'menu.arrearsReport',
        url: '/reports/arrears',
        icon: FileClock,
        requiredPermission: 'finance-reports.read',
      },
      {
        key: 'savings-report',
        title: 'menu.savingsReport',
        url: '/reports/savings',
        icon: FileSpreadsheet,
        requiredPermission: 'finance-reports.read',
      },
      {
        key: 'budgets',
        title: 'menu.budgets',
        url: '/budgets',
        icon: PieChart,
        requiredPermission: 'finance-budgets.read',
      },
      {
        key: 'integrations',
        title: 'menu.integrations',
        url: '/integrations',
        icon: ArrowDownToLine,
        requiredPermission: 'finance-integrations.post',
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
      {
        key: 'fee-configs',
        title: 'menu.feeConfigs',
        url: '/fee-configs',
        icon: SlidersHorizontal,
        requiredPermission: 'finance-fee-configs.manage',
      },
    ],
  },
]
