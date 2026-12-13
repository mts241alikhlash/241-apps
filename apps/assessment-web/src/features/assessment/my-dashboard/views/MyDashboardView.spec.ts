// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import { myDashboardApi } from '../api/myDashboardApi'
import MyDashboardView from './MyDashboardView.vue'

const granted = vi.hoisted(() => ({ codes: [] as string[] }))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useRoleGuard: () => ({ can: (code: string) => granted.codes.includes(code) }),
}))
vi.mock('../api/myDashboardApi', () => ({
  myDashboardApi: {
    getInstitutionDashboard: vi.fn(),
    getMyDashboard: vi.fn(),
  },
}))

function render() {
  return mount(MyDashboardView, {
    global: {
      plugins: [
        createPinia(),
        [
          VueQueryPlugin,
          {
            queryClient: new QueryClient({
              defaultOptions: { queries: { retry: false } },
            }),
          },
        ],
      ],
    },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('MyDashboardView', () => {
  it('shows an empty dashboard to a role without dashboard permissions', async () => {
    granted.codes = []

    const w = render()
    await flushPromises()

    expect(myDashboardApi.getInstitutionDashboard).not.toHaveBeenCalled()
    expect(w.text()).toContain('Belum ada dasbor')
  })
})
