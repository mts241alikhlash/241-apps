import type { GetDashboardUseCase } from '../../application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardController } from './dashboard.controller.js'

describe('DashboardController', () => {
  it('maps dashboard domain output to response DTO numbers', async () => {
    const getDashboard = {
      execute: vi.fn().mockResolvedValue({
        totalCashBalanceCents: 1_500_000_00n,
        totalFundCashBalanceCents: 1_500_000_00n,
        pendingApprovalCount: 2,
        totalReceivablesCents: 1_350_000_00n,
        overdueReceivablesCents: 150_000_00n,
        totalSavingsLiabilityCents: 450_000_00n,
        activeBudgetAbsorptionPercent: 42.5,
        overBudgetCategoriesCount: 1,
        cashAccounts: [
          {
            id: 'ca-1',
            code: 'KAS_TUNAI',
            name: 'Kas Tunai',
            type: 'CASH',
            isDefault: true,
            isActive: true,
            balanceCents: 1_500_000_00n,
          },
        ],
        funds: [
          {
            id: 'f-1',
            code: 'SPP',
            name: 'SPP & Operasional',
            restriction: 'UNRESTRICTED',
            kind: 'OPERATIONAL',
            isActive: true,
            cashBalanceCents: 1_500_000_00n,
          },
        ],
        monthlySeries: [
          {
            month: '2026-12',
            year: 2026,
            monthNumber: 12,
            inflowCents: 500_000_00n,
            outflowCents: 200_000_00n,
            netCents: 300_000_00n,
          },
        ],
      }),
    } as unknown as GetDashboardUseCase

    const controller = new DashboardController(getDashboard)
    const dto = await controller.getDashboard({ year: 2026 })

    expect(dto.totalCashBalance).toBe(1_500_000)
    expect(dto.pendingApprovalCount).toBe(2)
    expect(dto.totalReceivables).toBe(1_350_000)
    expect(dto.overdueReceivables).toBe(150_000)
    expect(dto.totalSavingsLiability).toBe(450_000)
    expect(dto.activeBudgetAbsorptionPercent).toBe(42.5)
    expect(dto.overBudgetCategoriesCount).toBe(1)
    expect(dto.cashAccounts[0].balance).toBe(1_500_000)
    expect(dto.funds[0].cashBalance).toBe(1_500_000)
    expect(dto.monthlySeries[0]).toEqual({
      month: '2026-12',
      year: 2026,
      monthNumber: 12,
      inflow: 500_000,
      outflow: 200_000,
      net: 300_000,
    })
  })
})
