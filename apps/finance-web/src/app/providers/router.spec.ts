// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '@mts241alikhlash/platform/auth'
import { menuSections } from '@/config/menuConfig'
import router, { appLayout, landingPath, routes } from './router'

const createTestRouter = () =>
  createRouter({ history: createMemoryHistory(), routes })

describe('finance route tree', () => {
  it('resolves every menu item url to a defined route inside appLayout', () => {
    const instance = createTestRouter()
    for (const section of menuSections) {
      for (const item of section.items) {
        for (const target of item.items ?? [item]) {
          const resolved = instance.resolve(target.url)
          expect(resolved.name, target.url).not.toBe('not-found')
          expect(resolved.meta.requiresAuth, target.url).toBe(true)
          expect(resolved.meta.breadcrumbs, target.url).toBeDefined()
          expect(resolved.matched[0]?.components?.default, target.url).toBe(
            appLayout,
          )
        }
      }
    }
  })

  it('enforces exact permission metadata on Stage 1 and Stage 2 routes', () => {
    const instance = createTestRouter()
    expect(instance.resolve('/').meta.requiredPermission).toBe(
      'finance-dashboards.read',
    )
    expect(
      instance.resolve('/transactions').meta.requiredAnyPermission,
    ).toEqual(['finance-transactions.create', 'finance-transactions.approve'])
    expect(instance.resolve('/transactions/new').meta.requiredPermission).toBe(
      'finance-transactions.create',
    )
    expect(
      instance.resolve('/transactions/tx-1/edit').meta.requiredPermission,
    ).toBe('finance-transactions.create')
    expect(instance.resolve('/transfers').meta.requiredAnyPermission).toEqual([
      'finance-transactions.create',
      'finance-transactions.approve',
      'finance-fund-transfers.manage',
    ])
    expect(instance.resolve('/approvals').meta.requiredPermission).toBe(
      'finance-transactions.approve',
    )
    expect(instance.resolve('/reports/cashbook').meta.requiredPermission).toBe(
      'finance-reports.read',
    )
    expect(
      instance.resolve('/reports/fund-cashbook').meta.requiredPermission,
    ).toBe('finance-reports.read')
    expect(
      instance.resolve('/reports/accounting').meta.requiredPermission,
    ).toBe('finance-reports.read')
    expect(instance.resolve('/reports/arrears').meta.requiredPermission).toBe(
      'finance-reports.read',
    )
    expect(instance.resolve('/reports/savings').meta.requiredPermission).toBe(
      'finance-reports.read',
    )
    expect(instance.resolve('/journals').meta.requiredPermission).toBe(
      'finance-journals.manage',
    )
    expect(instance.resolve('/settings/funds').meta.requiredPermission).toBe(
      'finance-funds.manage',
    )
    expect(instance.resolve('/settings/accounts').meta.requiredPermission).toBe(
      'finance-accounts.manage',
    )
    expect(
      instance.resolve('/settings/periods').meta.requiredAnyPermission,
    ).toEqual([
      'finance-periods.close',
      'finance-periods.reopen',
      'finance-journals.manage',
    ])
    expect(instance.resolve('/fee-configs').meta.requiredPermission).toBe(
      'finance-fee-configs.manage',
    )
    expect(instance.resolve('/bills').meta.requiredAnyPermission).toEqual([
      'finance-bills.create',
      'finance-bills.adjust',
      'finance-bills.void',
    ])
    expect(
      instance.resolve('/bills/bill-1').meta.requiredAnyPermission,
    ).toEqual([
      'finance-bills.create',
      'finance-bills.adjust',
      'finance-bills.void',
    ])
    expect(instance.resolve('/payments').meta.requiredAnyPermission).toEqual([
      'finance-payments.create',
      'finance-payments.void',
    ])
    expect(instance.resolve('/deposits').meta.requiredAnyPermission).toEqual([
      'finance-payments.create',
      'finance-transactions.approve',
    ])
    expect(instance.resolve('/savings').meta.requiredAnyPermission).toEqual([
      'finance-savings.transact',
      'finance-savings.void',
    ])
    expect(
      instance.resolve('/savings/stu-user-1').meta.requiredAnyPermission,
    ).toEqual(['finance-savings.transact', 'finance-savings.void'])
    expect(instance.resolve('/my-finance').meta.requiredAnyPermission).toEqual([
      'finance-bills.read-own',
      'finance-savings.read-own',
    ])
    expect(instance.resolve('/integrations').meta.requiredPermission).toBe(
      'finance-integrations.post',
    )
    expect(instance.resolve('/budgets').meta.requiredPermission).toBe(
      'finance-budgets.read',
    )
    expect(instance.resolve('/budgets/plan-1').meta.requiredPermission).toBe(
      'finance-budgets.read',
    )
  })

  it('routes users via landingPath based on held permissions and routes STUDENT to /my-finance', () => {
    expect(landingPath(['finance-dashboards.read'])).toBe('/')
    expect(landingPath(['finance-transactions.approve'])).toBe('/approvals')
    expect(landingPath(['finance-transactions.create'])).toBe('/transactions')
    expect(landingPath(['finance-bills.create'])).toBe('/bills')
    expect(landingPath(['finance-payments.create'])).toBe('/payments')
    expect(landingPath(['finance-savings.transact'])).toBe('/savings')
    expect(landingPath(['finance-reports.read'])).toBe('/reports/cashbook')
    expect(landingPath(['finance-fee-configs.manage'])).toBe('/fee-configs')
    expect(landingPath(['finance-budgets.read'])).toBe('/budgets')
    expect(landingPath(['finance-integrations.post'])).toBe('/integrations')
    expect(landingPath(['finance-bills.read-own'])).toBe('/my-finance')
    expect(landingPath(['finance-savings.read-own'])).toBe('/my-finance')
    expect(
      landingPath(['finance-bills.read-own', 'finance-savings.read-own']),
    ).toBe('/my-finance')
    expect(landingPath([])).toBe('/profile')
  })

  it('redirects unauthenticated navigation to login and unauthorized navigation away from restricted routes', async () => {
    setActivePinia(createPinia())
    const store = useAuthStore()

    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')

    store.setUser({
      id: 'u1',
      name: 'TU Keuangan',
      identifier: 'tu',
      isActive: true,
      roles: ['FINANCE_STAFF'],
      permissions: ['finance-dashboards.read', 'finance-transactions.create'],
    })

    await router.push('/approvals')
    expect(router.currentRoute.value.path).toBe('/')
    await router.push('/integrations')
    expect(router.currentRoute.value.path).toBe('/')

    store.setUser({
      id: 'u2',
      name: 'Santri',
      identifier: 'santri',
      isActive: true,
      roles: ['STUDENT'],
      permissions: ['finance-bills.read-own', 'finance-savings.read-own'],
    })

    await router.push('/my-finance')
    expect(router.currentRoute.value.path).toBe('/my-finance')
    await router.push('/bills')
    expect(router.currentRoute.value.path).toBe('/my-finance')

    store.setUser({
      id: 'u3',
      name: 'Tanpa Izin',
      identifier: 'none',
      isActive: true,
      roles: ['USER'],
      permissions: [],
    })

    await router.push('/profile')
    expect(router.currentRoute.value.path).toBe('/profile')
    await router.push('/')
    expect(router.currentRoute.value.path).toBe('/profile')
  })
})
