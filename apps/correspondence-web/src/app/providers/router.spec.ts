// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@mts241alikhlash/platform/auth'
import { menuSections } from '@/config/menuConfig'
import router, { appLayout, landingPath, routes } from './router'

const createTestRouter = () =>
  createRouter({ history: createMemoryHistory(), routes })

describe('correspondence route tree and smart landing redirect', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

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

  it('enforces exact permission metadata on dashboard and my-dispositions routes', () => {
    const instance = createTestRouter()
    expect(instance.resolve('/').meta.requiredAnyPermission).toEqual([
      'correspondence-letters.read',
      'correspondence-incoming.read',
      'correspondence-dispositions.read',
    ])

    const myDispositions = instance.resolve('/my-dispositions')
    expect(myDispositions.name).toBe('correspondence-my-dispositions')
    expect(myDispositions.meta.requiredPermission).toBe(
      'correspondence-dispositions.read-own',
    )
  })

  it('routes self-service-only users to /my-dispositions via landingPath and stays on / for dashboard permissions', () => {
    expect(
      landingPath([
        'correspondence-dispositions.read-own',
        'correspondence-dispositions.update-own',
      ]),
    ).toBe('/my-dispositions')
    expect(landingPath(['correspondence-dispositions.read-own'])).toBe(
      '/my-dispositions',
    )
    expect(landingPath(['correspondence-letters.read'])).toBe('/')
    expect(landingPath(['correspondence-incoming.read'])).toBe('/')
    expect(landingPath(['correspondence-dispositions.read'])).toBe('/')
    expect(
      landingPath([
        'correspondence-letters.read',
        'correspondence-dispositions.read-own',
      ]),
    ).toBe('/')
    expect(landingPath(['correspondence-categories.read'])).toBe('/templates')
    expect(landingPath(['correspondence-settings.read'])).toBe('/settings')
    expect(landingPath([])).toBe('/profile')
  })

  it('redirects staff holding only read-own/update-own from / to /my-dispositions without looping', async () => {
    const store = useAuthStore()

    await router.push('/')
    expect(router.currentRoute.value.name).toBe('login')

    store.setUser({
      id: 'staff-1',
      name: 'Pegawai',
      identifier: 'pegawai1',
      isActive: true,
      roles: ['EMPLOYEE'],
      permissions: [
        'correspondence-dispositions.read-own',
        'correspondence-dispositions.update-own',
      ],
    })

    await router.push('/')
    expect(router.currentRoute.value.path).toBe('/my-dispositions')

    await router.push('/outgoing')
    expect(router.currentRoute.value.path).toBe('/my-dispositions')

    await router.push('/my-dispositions')
    expect(router.currentRoute.value.path).toBe('/my-dispositions')
  })

  it('keeps TU and leadership users on / when holding correspondence read permissions', async () => {
    const store = useAuthStore()

    store.setUser({
      id: 'tu-1',
      name: 'Staf TU',
      identifier: 'tu1',
      isActive: true,
      roles: ['ADMINISTRATION_STAFF'],
      permissions: ['correspondence-letters.read'],
    })

    await router.push('/')
    expect(router.currentRoute.value.path).toBe('/')

    store.setUser({
      id: 'kepala-1',
      name: 'Kepala Madrasah',
      identifier: 'kepala1',
      isActive: true,
      roles: ['PRINCIPAL'],
      permissions: [
        'correspondence-incoming.read',
        'correspondence-dispositions.read',
      ],
    })

    await router.push('/')
    expect(router.currentRoute.value.path).toBe('/')
  })
})
