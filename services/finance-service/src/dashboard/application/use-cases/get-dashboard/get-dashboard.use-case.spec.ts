import { ConfigService } from '@nestjs/config'
import type { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import type { IBudgetSummaryPort } from '../../../../budget/domain/repositories/budget-summary.port.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import type { IDashboardQueryRepository } from '../../../domain/repositories/dashboard-query.repository.js'
import { GetDashboardUseCase } from './get-dashboard.use-case.js'

describe('GetDashboardUseCase', () => {
  it('returns live cash accounts, funds, pending approval count, receivables, savings liability, and monthly series', async () => {
    const cashAccounts = {
      findAll: vi.fn().mockResolvedValue([
        {
          id: 'ca-1',
          code: 'KAS_TUNAI',
          name: 'Kas Tunai',
          type: 'CASH',
          bankName: null,
          accountNumber: null,
          accountHolder: null,
          coaAccountId: 'coa-1101',
          isDefault: true,
          isActive: true,
          deletedAt: null,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          updatedAt: new Date('2026-01-01T00:00:00Z'),
        },
        {
          id: 'ca-2',
          code: 'BANK_BSI',
          name: 'Bank BSI',
          type: 'BANK',
          bankName: 'BSI',
          accountNumber: '123456',
          accountHolder: 'MTs 241',
          coaAccountId: 'coa-1102',
          isDefault: false,
          isActive: true,
          deletedAt: null,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          updatedAt: new Date('2026-01-01T00:00:00Z'),
        },
      ]),
    } as unknown as ICashAccountRepository

    const funds = {
      findAll: vi.fn().mockResolvedValue([
        {
          id: 'fund-spp',
          code: 'SPP',
          name: 'SPP & Operasional',
          restriction: 'UNRESTRICTED',
          kind: 'OPERATIONAL',
          description: null,
          isSystem: false,
          isActive: true,
          sortOrder: 1,
          deletedAt: null,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          updatedAt: new Date('2026-01-01T00:00:00Z'),
        },
        {
          id: 'fund-ujian',
          code: 'UJIAN',
          name: 'Ujian',
          restriction: 'RESTRICTED',
          kind: 'OPERATIONAL',
          description: null,
          isSystem: false,
          isActive: true,
          sortOrder: 2,
          deletedAt: null,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          updatedAt: new Date('2026-01-01T00:00:00Z'),
        },
      ]),
    } as unknown as IFundRepository

    const ledger = {
      getBalancesSnapshot: vi.fn().mockResolvedValue({
        cashAccountBalances: new Map([
          ['ca-1', 1_000_000_00n],
          ['ca-2', 2_500_000_00n],
        ]),
        fundCashBalances: new Map([
          ['fund-spp', 2_000_000_00n],
          ['fund-ujian', 1_500_000_00n],
        ]),
      }),
    } as unknown as ILedgerPort

    const dashboardRepo = {
      getPendingApprovalCount: vi.fn().mockResolvedValue(3),
      getMonthlyCashFlows: vi.fn().mockResolvedValue([
        {
          month: '2026-12',
          inflowCents: 900_000_00n,
          outflowCents: 350_000_00n,
        },
      ]),
    } as unknown as IDashboardQueryRepository

    const billReads = {
      getReceivablesSummary: vi.fn().mockResolvedValue({
        totalReceivablesCents: 1_350_000_00n,
        overdueReceivablesCents: 150_000_00n,
      }),
    } as unknown as IBillReadPort

    const savings = {
      sumTotalLiability: vi.fn().mockResolvedValue(450_000_00n),
    } as unknown as ISavingsRepository

    const budgetSummary: IBudgetSummaryPort = {
      getActiveSummary: vi.fn().mockResolvedValue({
        activeBudgetPlanId: 'plan-1',
        activeBudgetAbsorptionPercent: 42.5,
        overBudgetCategoriesCount: 1,
      }),
    }

    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const useCase = new GetDashboardUseCase(
      cashAccounts,
      funds,
      ledger,
      dashboardRepo,
      billReads,
      savings,
      budgetSummary,
      config,
    )

    const result = await useCase.execute({ year: 2026 })

    expect(result.totalCashBalanceCents).toBe(3_500_000_00n)
    expect(result.totalFundCashBalanceCents).toBe(3_500_000_00n)
    expect(result.pendingApprovalCount).toBe(3)
    expect(result.totalReceivablesCents).toBe(1_350_000_00n)
    expect(result.overdueReceivablesCents).toBe(150_000_00n)
    expect(result.totalSavingsLiabilityCents).toBe(450_000_00n)
    expect(result.activeBudgetAbsorptionPercent).toBe(42.5)
    expect(result.overBudgetCategoriesCount).toBe(1)
    expect(result.cashAccounts).toHaveLength(2)
    expect(result.funds).toHaveLength(2)
    expect(result.monthlySeries).toHaveLength(12)
    expect(result.monthlySeries[11]).toEqual({
      month: '2026-12',
      year: 2026,
      monthNumber: 12,
      inflowCents: 900_000_00n,
      outflowCents: 350_000_00n,
      netCents: 550_000_00n,
    })
  })
})
