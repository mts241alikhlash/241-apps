// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dashboardApi } from '../api/dashboardApi'
import DashboardView from './DashboardView.vue'

const held = vi.hoisted(() => ({ codes: [] as string[] }))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useAuthSession: () => ({
    hasPermission: (code: string) => held.codes.includes(code),
  }),
}))

vi.mock('../api/dashboardApi', () => ({
  dashboardApi: {
    getDashboard: vi.fn(),
  },
}))

const sampleDashboard = {
  totalCashBalance: 4100000,
  totalFundCashBalance: 4100000,
  pendingApprovalCount: 3,
  totalReceivables: 0,
  overdueReceivables: 0,
  totalSavingsLiability: 0,
  activeBudgetAbsorptionPercent: null,
  overBudgetCategoriesCount: 0,
  cashAccounts: [
    {
      id: 'ca-1',
      code: 'KAS_TUNAI',
      name: 'Kas Tunai Bendahara',
      type: 'CASH' as const,
      isDefault: true,
      isActive: true,
      balance: 1500000,
    },
    {
      id: 'ca-2',
      code: 'BANK_BSI',
      name: 'Bank BSI Operasional',
      type: 'BANK' as const,
      isDefault: false,
      isActive: true,
      balance: 2600000,
    },
  ],
  funds: [
    {
      id: 'fund-1',
      code: 'SPP',
      name: 'SPP & Operasional',
      restriction: 'UNRESTRICTED' as const,
      kind: 'OPERATIONAL' as const,
      isActive: true,
      cashBalance: 3100000,
    },
    {
      id: 'fund-2',
      code: 'TABUNGAN',
      name: 'Tabungan Santri',
      restriction: 'RESTRICTED' as const,
      kind: 'SAVINGS' as const,
      isActive: true,
      cashBalance: 1000000,
    },
  ],
  monthlySeries: [
    {
      month: '2026-11',
      year: 2026,
      monthNumber: 11,
      inflow: 2000000,
      outflow: 900000,
      net: 1100000,
    },
    {
      month: '2026-12',
      year: 2026,
      monthNumber: 12,
      inflow: 3500000,
      outflow: 500000,
      net: 3000000,
    },
  ],
}

function renderDashboard() {
  return mount(DashboardView, {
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
      stubs: {
        RouterLink: {
          props: ['to'],
          template:
            "<a :href=\"typeof to === 'string' ? to : '#'\"><slot /></a>",
        },
      },
    },
  })
}

describe('Finance DashboardView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    held.codes = ['finance-dashboards.read']
    vi.mocked(dashboardApi.getDashboard).mockResolvedValue(sampleDashboard)
  })

  it('renders total Kas & Bank, per-CashAccount balances, per-Fund balances, and monthly inflow/outflow summary', async () => {
    const wrapper = renderDashboard()
    await flushPromises()

    const text = wrapper.text()
    expect(text).toContain('4.100.000')
    expect(text).toContain('Kas Tunai Bendahara')
    expect(text).toContain('1.500.000')
    expect(text).toContain('Bank BSI Operasional')
    expect(text).toContain('2.600.000')
    expect(text).toContain('SPP & Operasional')
    expect(text).toContain('3.100.000')
    expect(text).toContain('Tabungan Santri')
    expect(text).toContain('1.000.000')
    expect(text).toContain('Desember 2026')
    expect(text).toContain('3.500.000')
    expect(text).toContain('500.000')
    wrapper.unmount()
  })

  it('renders totalReceivables, overdueReceivables, and totalSavingsLiability cards', async () => {
    vi.mocked(dashboardApi.getDashboard).mockResolvedValueOnce({
      ...sampleDashboard,
      totalReceivables: 1750000,
      overdueReceivables: 350000,
      totalSavingsLiability: 825000,
    })

    const wrapper = renderDashboard()
    await flushPromises()

    const receivablesCard = wrapper.get(
      '[data-testid="dashboard-total-receivables-card"]',
    )
    expect(receivablesCard.text()).toContain('Total Piutang (Tagihan Terbuka)')
    expect(receivablesCard.text()).toContain('1.750.000')

    const overdueCard = wrapper.get(
      '[data-testid="dashboard-overdue-receivables-card"]',
    )
    expect(overdueCard.text()).toContain('Piutang Jatuh Tempo')
    expect(overdueCard.text()).toContain('350.000')

    const savingsCard = wrapper.get(
      '[data-testid="dashboard-savings-liability-card"]',
    )
    expect(savingsCard.text()).toContain('Total Titipan Tabungan')
    expect(savingsCard.text()).toContain('825.000')
    wrapper.unmount()
  })

  it('shows the pending approvals alert card only when user holds finance-transactions.approve', async () => {
    held.codes = ['finance-dashboards.read']
    const withoutApprove = renderDashboard()
    await flushPromises()
    expect(
      withoutApprove.find('[data-testid="pending-approvals-alert"]').exists(),
    ).toBe(false)
    withoutApprove.unmount()

    held.codes = ['finance-dashboards.read', 'finance-transactions.approve']
    const withApprove = renderDashboard()
    await flushPromises()
    const alert = withApprove.find('[data-testid="pending-approvals-alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('3')
    expect(alert.html()).toContain('/approvals')
    withApprove.unmount()
  })

  it('shows error state and retries loading when dashboard request fails', async () => {
    vi.mocked(dashboardApi.getDashboard).mockRejectedValueOnce(
      new Error('fail'),
    )
    const wrapper = renderDashboard()
    await flushPromises()

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    vi.mocked(dashboardApi.getDashboard).mockResolvedValueOnce(sampleDashboard)
    await wrapper.get('[data-testid="dashboard-retry"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Kas Tunai Bendahara')
    wrapper.unmount()
  })

  it('renders RAPBM budget absorption card with active metrics and null fallback state', async () => {
    vi.mocked(dashboardApi.getDashboard).mockResolvedValueOnce({
      ...sampleDashboard,
      activeBudgetAbsorptionPercent: 68.5,
      overBudgetCategoriesCount: 2,
    })

    const activeWrapper = renderDashboard()
    await flushPromises()
    const activeCard = activeWrapper.get(
      '[data-testid="dashboard-budget-card"]',
    )
    expect(activeCard.text()).toContain('68,5%')
    expect(activeCard.text()).toContain('2')
    activeWrapper.unmount()

    vi.mocked(dashboardApi.getDashboard).mockResolvedValueOnce({
      ...sampleDashboard,
      activeBudgetAbsorptionPercent: null,
      overBudgetCategoriesCount: 0,
    })

    const emptyWrapper = renderDashboard()
    await flushPromises()
    const emptyCard = emptyWrapper.get('[data-testid="dashboard-budget-card"]')
    expect(emptyCard.text()).toContain('Belum ada RAPBM aktif')
    emptyWrapper.unmount()
  })
})
