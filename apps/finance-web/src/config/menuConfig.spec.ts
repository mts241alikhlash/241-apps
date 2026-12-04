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
]

const STUDENT_PERMISSIONS = ['finance-bills.read-own']

describe('menuConfig RBAC visibility', () => {
  it('shows FINANCE_STAFF dashboard, daily cash, transfers, and reports while hiding Persetujuan Keluar and manage menus', () => {
    const urls = visibleUrls(FINANCE_STAFF_PERMISSIONS, ['FINANCE_STAFF'])

    expect(urls).toEqual([
      '/',
      '/transactions',
      '/transfers',
      '/reports/cashbook',
      '/reports/fund-cashbook',
      '/reports/accounting',
    ])
    expect(urls).not.toContain('/approvals')
    expect(urls).not.toContain('/journals')
    expect(urls).not.toContain('/settings/funds')
    expect(urls).not.toContain('/settings/accounts')
    expect(urls).not.toContain('/settings/periods')
  })

  it('shows TREASURER every Stage 1 item including Persetujuan Keluar', () => {
    const urls = visibleUrls(TREASURER_PERMISSIONS, ['TREASURER'])

    expect(urls).toEqual([
      '/',
      '/transactions',
      '/transfers',
      '/approvals',
      '/reports/cashbook',
      '/reports/fund-cashbook',
      '/journals',
      '/reports/accounting',
      '/settings/funds',
      '/settings/accounts',
      '/settings/periods',
    ])
  })

  it('shows PRINCIPAL only Dasbor and all Reports without Persetujuan Keluar or write menus', () => {
    const urls = visibleUrls(PRINCIPAL_PERMISSIONS, ['PRINCIPAL'])

    expect(urls).toEqual([
      '/',
      '/reports/cashbook',
      '/reports/fund-cashbook',
      '/reports/accounting',
    ])
    expect(urls).not.toContain('/approvals')
    expect(urls).not.toContain('/transactions')
    expect(urls).not.toContain('/transfers')
    expect(urls).not.toContain('/journals')
    expect(urls).not.toContain('/settings/funds')
    expect(urls).not.toContain('/settings/accounts')
    expect(urls).not.toContain('/settings/periods')
  })

  it('shows STUDENT an empty Stage 1 staff menu', () => {
    expect(visibleUrls(STUDENT_PERMISSIONS, ['STUDENT'])).toEqual([])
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
