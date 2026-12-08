// @vitest-environment happy-dom
import { defineComponent } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dashboardService } from '../services/dashboardService'
import { useDashboard } from './useDashboard'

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

describe('useDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    held.codes = ['correspondence-letters.read', 'correspondence-settings.read']
    vi.mocked(dashboardService.getSummary).mockImplementation((year) =>
      Promise.resolve({
        year: year ?? 2026,
        outgoingIssuedCount: 12,
        outgoingDraftCount: 3,
        outgoingReservedCount: 2,
        incomingCount: 5,
        pendingDispositionCount: 1,
      }),
    )
    vi.mocked(dashboardService.getContext).mockResolvedValue({
      activeAcademicYearName: '2026/2027',
      degraded: false,
      schoolProfile: {
        name: 'MTs Persis 241 Al-Ikhlash',
        npsn: '20278901',
        nsm: '121232040001',
        address: 'Jl. Madrasah No. 1',
        phone: '022-5550199',
        email: 'surat@mts241.sch.id',
      },
    })
    vi.mocked(dashboardService.getLogoPreviewBlob).mockResolvedValue(null)
  })

  it('loads summary and context and refetches summary when selectedYear changes', async () => {
    let state!: ReturnType<typeof useDashboard>
    const Host = defineComponent({
      setup() {
        state = useDashboard()
        return () => null
      },
    })

    const wrapper = mount(Host, {
      global: {
        plugins: [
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
    await flushPromises()

    expect(dashboardService.getSummary).toHaveBeenCalledWith(
      state.selectedYear.value,
    )
    expect(dashboardService.getContext).toHaveBeenCalledTimes(1)
    expect(dashboardService.getLogoPreviewBlob).toHaveBeenCalledTimes(1)
    expect(state.summary.value?.outgoingIssuedCount).toBe(12)
    expect(state.context.value?.activeAcademicYearName).toBe('2026/2027')
    expect(state.canReadLetters.value).toBe(true)
    expect(state.canReadSettings.value).toBe(true)
    expect(state.canReadTemplates.value).toBe(false)

    state.setYear(2025)
    await flushPromises()

    expect(dashboardService.getSummary).toHaveBeenCalledWith(2025)
    expect(state.summary.value?.year).toBe(2025)
    wrapper.unmount()
  })

  it('skips logo preview fetch when caller lacks letter and setting read permissions', async () => {
    held.codes = ['correspondence-dispositions.read-own']

    const Host = defineComponent({
      setup() {
        useDashboard()
        return () => null
      },
    })

    const wrapper = mount(Host, {
      global: {
        plugins: [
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
    await flushPromises()

    expect(dashboardService.getLogoPreviewBlob).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
