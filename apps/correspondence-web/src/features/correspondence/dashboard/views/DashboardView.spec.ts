// @vitest-environment happy-dom
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Select } from '@mts241alikhlash/ui/select'
import { dashboardService } from '../services/dashboardService'
import DashboardView from './DashboardView.vue'

const held = vi.hoisted(() => ({ codes: [] as string[] }))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useAuthSession: () => ({
    hasPermission: (code: string) => held.codes.includes(code),
    hasAnyPermission: (...codes: string[]) =>
      codes.some((code) => held.codes.includes(code)),
  }),
}))

vi.mock('../services/dashboardService', () => ({
  dashboardService: {
    getSummary: vi.fn(),
    getContext: vi.fn(),
    getLogoPreviewBlob: vi.fn(),
  },
}))

const sampleSummary = {
  year: new Date().getFullYear(),
  outgoingIssuedCount: 14,
  outgoingDraftCount: 4,
  outgoingReservedCount: 3,
  incomingCount: 9,
  pendingDispositionCount: 2,
}

const sampleContext = {
  activeAcademicYearName: '2026/2027',
  degraded: false,
  schoolProfile: {
    name: 'MTs Persis 241 Al-Ikhlash',
    npsn: '20278901',
    nsm: '121232040001',
    address: 'Jl. Raya Al-Ikhlash No. 241',
    phone: '022-123456',
    email: 'info@mts241.sch.id',
  },
}

const DummyView = { template: '<div />' }

async function renderDashboard(extraPaths: string[] = ['/profile']) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'correspondence-dashboard', component: DummyView },
      ...extraPaths.map((p) => ({ path: p, component: DummyView })),
      { path: '/:pathMatch(.*)*', name: 'not-found', component: DummyView },
    ],
  })
  await router.push('/')
  await router.isReady()

  return mount(DashboardView, {
    global: {
      plugins: [
        router,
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

describe('Correspondence DashboardView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
      'correspondence-incoming.read',
      'correspondence-incoming.create',
      'correspondence-dispositions.read-own',
      'correspondence-settings.read',
      'correspondence-categories.read',
    ]
    vi.mocked(dashboardService.getSummary).mockResolvedValue(sampleSummary)
    vi.mocked(dashboardService.getContext).mockResolvedValue(sampleContext)
    vi.mocked(dashboardService.getLogoPreviewBlob).mockResolvedValue(null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders the 4 primary KPI cards with reserved counter info, school context, and active academic year', async () => {
    const wrapper = await renderDashboard()
    await flushPromises()

    expect(wrapper.findAll('[data-testid^="dashboard-kpi-"]')).toHaveLength(4)

    const text = wrapper.text()
    expect(text).toContain('Surat Keluar Terbit')
    expect(text).toContain('14')
    expect(text).toContain('Draf Aktif')
    expect(text).toContain('4')
    expect(text).toContain('3 nomor dipesan')
    expect(text).toContain('Surat Masuk')
    expect(text).toContain('9')
    expect(text).toContain('Disposisi Menunggu')
    expect(text).toContain('2')
    expect(text).toContain('MTs Persis 241 Al-Ikhlash')
    expect(text).toContain('2026/2027')
    expect(text).toContain('121232040001')
    expect(
      wrapper.find('[data-testid="context-degraded-alert"]').exists(),
    ).toBe(false)
    wrapper.unmount()
  })

  it('shows degraded indicator when context lookup is degraded', async () => {
    vi.mocked(dashboardService.getContext).mockResolvedValueOnce({
      activeAcademicYearName: null,
      degraded: true,
      schoolProfile: null,
    })

    const wrapper = await renderDashboard()
    await flushPromises()

    const degraded = wrapper.find('[data-testid="context-degraded-alert"]')
    expect(degraded.exists()).toBe(true)
    expect(degraded.text()).toContain('terbatas')
    wrapper.unmount()
  })

  it('shows error state and retries loading when dashboard request fails', async () => {
    vi.mocked(dashboardService.getSummary).mockRejectedValueOnce(
      new Error('fail'),
    )
    const wrapper = await renderDashboard()
    await flushPromises()

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    vi.mocked(dashboardService.getSummary).mockResolvedValueOnce(sampleSummary)
    await wrapper.get('[data-testid="dashboard-retry"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Surat Keluar Terbit')
    expect(wrapper.text()).toContain('14')
    wrapper.unmount()
  })

  it('shows quick action links only for registered routes that match user permissions', async () => {
    const profileOnly = await renderDashboard(['/profile'])
    await flushPromises()
    expect(profileOnly.find('a[href="/outgoing/new"]').exists()).toBe(false)
    expect(profileOnly.find('a[href="/incoming"]').exists()).toBe(false)
    expect(profileOnly.find('a[href="/my-dispositions"]').exists()).toBe(false)
    expect(profileOnly.find('a[href="/settings"]').exists()).toBe(false)
    expect(profileOnly.find('a[href="/profile"]').exists()).toBe(true)
    profileOnly.unmount()

    const withAllRoutes = await renderDashboard([
      '/profile',
      '/outgoing',
      '/outgoing/new',
      '/incoming',
      '/my-dispositions',
      '/templates',
      '/settings',
    ])
    await flushPromises()
    expect(withAllRoutes.find('a[href="/outgoing/new"]').text()).toContain(
      'Buat Surat Keluar',
    )
    expect(withAllRoutes.find('a[href="/incoming"]').text()).toContain(
      'Catat Surat Masuk',
    )
    expect(withAllRoutes.find('a[href="/my-dispositions"]').text()).toContain(
      'Disposisi Saya',
    )
    expect(withAllRoutes.find('a[href="/templates"]').text()).toContain(
      'Kategori & Template',
    )
    expect(withAllRoutes.find('a[href="/settings"]').text()).toContain(
      'Pengaturan',
    )
    withAllRoutes.unmount()

    held.codes = ['correspondence-letters.read', 'correspondence-incoming.read']
    const readOnlyRoutes = await renderDashboard([
      '/profile',
      '/outgoing',
      '/outgoing/new',
      '/incoming',
      '/my-dispositions',
    ])
    await flushPromises()
    expect(readOnlyRoutes.find('a[href="/outgoing/new"]').exists()).toBe(false)
    expect(readOnlyRoutes.find('a[href="/outgoing"]').exists()).toBe(true)
    expect(readOnlyRoutes.find('a[href="/incoming"]').text()).toContain(
      'Surat Masuk',
    )
    expect(readOnlyRoutes.find('a[href="/my-dispositions"]').exists()).toBe(
      false,
    )
    readOnlyRoutes.unmount()
  })

  it('refetches summary when year selector changes', async () => {
    const wrapper = await renderDashboard()
    await flushPromises()

    const select = wrapper.findComponent(Select)
    select.vm.$emit('update:modelValue', '2025')
    await flushPromises()

    expect(dashboardService.getSummary).toHaveBeenCalledWith(2025)
    wrapper.unmount()
  })
})
