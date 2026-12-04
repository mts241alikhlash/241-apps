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

  it('enforces exact permission metadata on Stage 1 routes', () => {
    const instance = createTestRouter()
    expect(instance.resolve('/').meta.requiredPermission).toBe(
      'finance-dashboards.read',
    )
    expect(
      instance.resolve('/transactions').meta.requiredAnyPermission,
    ).toEqual(['finance-transactions.create', 'finance-transactions.approve'])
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
  })

  it('routes users via landingPath based on held permissions and falls back to /profile', () => {
    expect(landingPath(['finance-dashboards.read'])).toBe('/')
    expect(landingPath(['finance-transactions.approve'])).toBe('/approvals')
    expect(landingPath(['finance-transactions.create'])).toBe('/transactions')
    expect(landingPath(['finance-reports.read'])).toBe('/reports/cashbook')
    expect(landingPath(['finance-bills.read-own'])).toBe('/profile')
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

    store.setUser({
      id: 'u2',
      name: 'Santri',
      identifier: 'santri',
      isActive: true,
      roles: ['STUDENT'],
      permissions: [],
    })

    await router.push('/profile')
    expect(router.currentRoute.value.path).toBe('/profile')
    await router.push('/')
    expect(router.currentRoute.value.path).toBe('/profile')
  })
})
