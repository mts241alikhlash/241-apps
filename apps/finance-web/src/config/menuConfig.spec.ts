import { computed, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { useMenuVisibility } from '@mts241alikhlash/web-shared/composables/useMenuVisibility'
import id from '@/i18n/locales/id'
import en from '@/i18n/locales/en'
import { menuSections } from './menuConfig'

function visibleUrls(permissions: string[], roles: string[] = []) {
  const { filteredSections } = useMenuVisibility(menuSections, {
    roles: ref(roles),
    permissions: ref(permissions),
  })
  return computed(() =>
    filteredSections.value.flatMap((section) =>
      section.items.flatMap((item) =>
        item.items ? item.items.map((sub) => sub.url) : [item.url],
      ),
    ),
  ).value
}

const FINANCE_STAFF_PERMISSIONS = [
  'finance-dashboards.read',
  'finance-accounts.read',
  'finance-funds.read',
  'finance-periods.read',
  'finance-transactions.read',
  'finance-transactions.create',
  'finance-transactions.submit',
  'finance-fund-transfers.read',
  'finance-journals.read',
  'finance-reports.read',
  'finance-reports.export',
  'finance-fee-configs.read',
  'finance-bills.read',
  'finance-bills.create',
  'finance-payments.read',
  'finance-payments.create',
  'finance-savings.read',
  'finance-savings.transact',
  'finance-integrations.read',
  'finance-budgets.read',
]

const TREASURER_PERMISSIONS = [
  ...FINANCE_STAFF_PERMISSIONS,
  'finance-accounts.manage',
  'finance-funds.manage',
  'finance-periods.close',
  'finance-periods.reopen',
  'finance-transactions.approve',
  'finance-transactions.void',
  'finance-fund-transfers.manage',
  'finance-journals.manage',
  'finance-fee-configs.manage',
  'finance-bills.adjust',
  'finance-bills.void',
  'finance-payments.void',
  'finance-savings.void',
  'finance-integrations.post',
  'finance-budgets.manage',
  'finance-budgets.approve',
]

const PRINCIPAL_PERMISSIONS = [
  'finance-dashboards.read',
  'finance-accounts.read',
  'finance-funds.read',
  'finance-periods.read',
  'finance-transactions.read',
  'finance-fund-transfers.read',
  'finance-journals.read',
  'finance-reports.read',
  'finance-reports.export',
  'finance-fee-configs.read',
  'finance-bills.read',
  'finance-payments.read',
  'finance-savings.read',
  'finance-integrations.read',
  'finance-budgets.read',
]

const STUDENT_PERMISSIONS = [
  'finance-bills.read-own',
  'finance-savings.read-own',
]

describe('menuConfig RBAC visibility', () => {
  it('shows FINANCE_STAFF dashboard, daily cash, transfers, Stage 2 operations, and reports while hiding approvals and manage menus', () => {
    const urls = visibleUrls(FINANCE_STAFF_PERMISSIONS, ['FINANCE_STAFF'])

    expect(urls).toEqual([
      '/',
      '/transactions',
      '/transfers',
      '/bills',
      '/payments',
      '/deposits',
      '/savings',
      '/reports/cashbook',
      '/reports/fund-cashbook',
      '/reports/accounting',
      '/reports/arrears',
      '/reports/savings',
      '/budgets',
    ])
    expect(urls).not.toContain('/approvals')
    expect(urls).not.toContain('/integrations')
    expect(urls).not.toContain('/journals')
    expect(urls).not.toContain('/settings/funds')
    expect(urls).not.toContain('/settings/accounts')
    expect(urls).not.toContain('/settings/periods')
    expect(urls).not.toContain('/fee-configs')
    expect(urls).not.toContain('/my-finance')
  })

  it('shows TREASURER every Stage 1 and Stage 2 staff item excluding /my-finance', () => {
    const urls = visibleUrls(TREASURER_PERMISSIONS, ['TREASURER'])

    expect(urls).toEqual([
      '/',
      '/transactions',
      '/transfers',
      '/approvals',
      '/bills',
      '/payments',
      '/deposits',
      '/savings',
      '/reports/cashbook',
      '/reports/fund-cashbook',
      '/reports/accounting',
      '/reports/arrears',
      '/reports/savings',
      '/journals',
      '/budgets',
      '/integrations',
      '/settings/funds',
      '/settings/accounts',
      '/settings/periods',
      '/fee-configs',
    ])
    expect(urls).not.toContain('/my-finance')
  })

  it('groups staff menus into collapsible parent items and hides empty groups by permission', () => {
    const treasurerSections = useMenuVisibility(menuSections, {
      roles: ref(['TREASURER']),
      permissions: ref(TREASURER_PERMISSIONS),
    }).filteredSections.value

    expect(treasurerSections.map((section) => section.key)).toEqual([
      'overview',
      'finance',
    ])
    expect(
      treasurerSections
        .find((section) => section.key === 'finance')
        ?.items.map((item) => item.key),
    ).toEqual(['cash', 'billing', 'reports', 'accounting', 'settings'])

    const principalSections = useMenuVisibility(menuSections, {
      roles: ref(['PRINCIPAL']),
      permissions: ref(PRINCIPAL_PERMISSIONS),
    }).filteredSections.value

    expect(
      principalSections
        .find((section) => section.key === 'finance')
        ?.items.map((item) => item.key),
    ).toEqual(['reports', 'accounting'])
  })

  it('shows PRINCIPAL only Dasbor and all Reports without operational Stage 1/2 write menus', () => {
    const urls = visibleUrls(PRINCIPAL_PERMISSIONS, ['PRINCIPAL'])

    expect(urls).toEqual([
      '/',
      '/reports/cashbook',
      '/reports/fund-cashbook',
      '/reports/accounting',
      '/reports/arrears',
      '/reports/savings',
      '/budgets',
    ])
    expect(urls).not.toContain('/approvals')
    expect(urls).not.toContain('/integrations')
    expect(urls).not.toContain('/transactions')
    expect(urls).not.toContain('/transfers')
    expect(urls).not.toContain('/bills')
    expect(urls).not.toContain('/payments')
    expect(urls).not.toContain('/deposits')
    expect(urls).not.toContain('/savings')
    expect(urls).not.toContain('/fee-configs')
    expect(urls).not.toContain('/journals')
    expect(urls).not.toContain('/settings/funds')
    expect(urls).not.toContain('/settings/accounts')
    expect(urls).not.toContain('/settings/periods')
    expect(urls).not.toContain('/my-finance')
  })

  it('shows STUDENT ONLY /my-finance (Keuangan Saya)', () => {
    expect(visibleUrls(STUDENT_PERMISSIONS, ['STUDENT'])).toEqual([
      '/my-finance',
    ])
    expect(visibleUrls(['finance-bills.read-own'], ['STUDENT'])).toEqual([
      '/my-finance',
    ])
    expect(visibleUrls(['finance-savings.read-own'], ['STUDENT'])).toEqual([
      '/my-finance',
    ])
  })

  it('keeps every menu label at most 26 characters and defined in both locales', () => {
    const read = (obj: unknown, key: string) =>
      key.split('.').reduce<unknown>((acc, part) => {
        if (acc && typeof acc === 'object' && part in acc) {
          return (acc as Record<string, unknown>)[part]
        }
        return undefined
      }, obj)

    for (const key of menuSections.flatMap((section) => [
      section.label,
      ...section.items.flatMap((item) => [
        item.title,
        ...(item.items ?? []).map((sub) => sub.title),
      ]),
    ])) {
      const idLabel = read(id, key)
      const enLabel = read(en, key)
      expect(idLabel, `id missing ${key}`).toBeTypeOf('string')
      expect(enLabel, `en missing ${key}`).toBeTypeOf('string')
      expect(
        (idLabel as string).length,
        `${key} exceeds 26 chars`,
      ).toBeLessThanOrEqual(26)
    }
  })
})
