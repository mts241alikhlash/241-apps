import {
  FileSpreadsheet,
  LayoutDashboard,
  NotebookPen,
  Receipt,
  SlidersHorizontal,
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
    key: 'finance',
    label: 'menu.section.finance',
    items: [
      {
        key: 'cash',
        title: 'menu.cashGroup',
        url: '#',
        icon: Wallet,
        items: [
          {
            key: 'transactions',
            title: 'menu.transactions',
            url: '/transactions',
            requiredAnyPermission: [
              'finance-transactions.create',
              'finance-transactions.approve',
            ],
          },
          {
            key: 'transfers',
            title: 'menu.transfers',
            url: '/transfers',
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
            requiredPermission: 'finance-transactions.approve',
          },
        ],
      },
      {
        key: 'billing',
        title: 'menu.billingGroup',
        url: '#',
        icon: Receipt,
        items: [
          {
            key: 'bills',
            title: 'menu.bills',
            url: '/bills',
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
            requiredAnyPermission: [
              'finance-payments.create',
              'finance-payments.void',
            ],
          },
          {
            key: 'deposits',
            title: 'menu.deposits',
            url: '/deposits',
            requiredAnyPermission: [
              'finance-payments.create',
              'finance-transactions.approve',
            ],
          },
          {
            key: 'savings',
            title: 'menu.savings',
            url: '/savings',
            requiredAnyPermission: [
              'finance-savings.transact',
              'finance-savings.void',
            ],
          },
        ],
      },
      {
        key: 'reports',
        title: 'menu.reportsGroup',
        url: '#',
        icon: FileSpreadsheet,
        items: [
          {
            key: 'cashbook',
            title: 'menu.cashbook',
            url: '/reports/cashbook',
            requiredPermission: 'finance-reports.read',
          },
          {
            key: 'fund-cashbook',
            title: 'menu.fundCashbook',
            url: '/reports/fund-cashbook',
            requiredPermission: 'finance-reports.read',
          },
          {
            key: 'accounting-reports',
            title: 'menu.accountingReports',
            url: '/reports/accounting',
            requiredPermission: 'finance-reports.read',
          },
          {
            key: 'arrears-report',
            title: 'menu.arrearsReport',
            url: '/reports/arrears',
            requiredPermission: 'finance-reports.read',
          },
          {
            key: 'savings-report',
            title: 'menu.savingsReport',
            url: '/reports/savings',
            requiredPermission: 'finance-reports.read',
          },
        ],
      },
      {
        key: 'accounting',
        title: 'menu.accountingGroup',
        url: '#',
        icon: NotebookPen,
        items: [
          {
            key: 'journals',
            title: 'menu.journals',
            url: '/journals',
            requiredPermission: 'finance-journals.manage',
          },
          {
            key: 'budgets',
            title: 'menu.budgets',
            url: '/budgets',
            requiredPermission: 'finance-budgets.read',
          },
          {
            key: 'integrations',
            title: 'menu.integrations',
            url: '/integrations',
            requiredPermission: 'finance-integrations.post',
          },
        ],
      },
      {
        key: 'settings',
        title: 'menu.settingsGroup',
        url: '#',
        icon: SlidersHorizontal,
        items: [
          {
            key: 'funds',
            title: 'menu.funds',
            url: '/settings/funds',
            requiredPermission: 'finance-funds.manage',
          },
          {
            key: 'accounts',
            title: 'menu.accounts',
            url: '/settings/accounts',
            requiredPermission: 'finance-accounts.manage',
          },
          {
            key: 'periods',
            title: 'menu.periods',
            url: '/settings/periods',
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
            requiredPermission: 'finance-fee-configs.manage',
          },
        ],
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
]
