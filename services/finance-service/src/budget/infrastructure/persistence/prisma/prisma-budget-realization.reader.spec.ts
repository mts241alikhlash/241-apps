import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { PrismaBudgetCheckAdapter } from './prisma-budget-check.adapter.js'
import {
  readCashRealizationFromPrisma,
  readCategoryOutflowRealizedFromPrisma,
} from './prisma-budget-realization.reader.js'
import { PrismaBudgetSummaryAdapter } from './prisma-budget-summary.adapter.js'

const START = new Date('2026-07-01T00:00:00.000Z')
const END = new Date('2027-06-30T00:00:00.000Z')
const TX_DATE = new Date('2026-12-04T00:00:00.000Z')

describe('Budget Prisma Readers & Adapters', () => {
  it('routes PAYROLL_IMPORT by category direction in readCashRealizationFromPrisma SQL and maps BigInt cents', async () => {
    const queryRaw = vi.fn().mockResolvedValue([
      {
        fund_id: 'fund-spp',
        fund_code: 'SPP',
        fund_name: 'SPP & Operasional',
        fund_kind: 'OPERATIONAL',
        fund_restriction: 'UNRESTRICTED',
        category_id: 'cat-4109',
        category_code: 'PEMASUKAN_LAINNYA',
        category_name: 'Pemasukan Lainnya',
        category_direction: 'INFLOW',
        inflow_realized: '200000.00',
        outflow_realized: '0.00',
      },
    ])
    const client = { $queryRaw: queryRaw } as unknown as PrismaService

    const rows = await readCashRealizationFromPrisma(client, START, END)

    expect(rows).toHaveLength(1)
    expect(rows[0].inflowRealizedCents).toBe(200_000_00n)
    expect(rows[0].outflowRealizedCents).toBe(0n)

    const [templateStrings] = queryRaw.mock.calls[0] as [TemplateStringsArray]
    const sql = templateStrings.join(' ')
    expect(sql).toContain(
      "cl.effective_source_type = 'PAYROLL_IMPORT' AND tc.direction = 'INFLOW'",
    )
    expect(sql).toContain(
      "cl.effective_source_type = 'PAYROLL_IMPORT' AND tc.direction = 'OUTFLOW'",
    )
  })

  it('reads single-category outflow realization via readCategoryOutflowRealizedFromPrisma', async () => {
    const client = {
      $queryRaw: vi.fn().mockResolvedValue([{ realized: '150000.50' }]),
    } as unknown as PrismaService

    const realized = await readCategoryOutflowRealizedFromPrisma(client, {
      startDate: START,
      endDate: END,
      fundId: 'fund-spp',
      categoryId: 'cat-out',
    })

    expect(realized).toBe(150_000_50n)
  })

  it('PrismaBudgetCheckAdapter checks active plan, locks tx, and reports exceeded vs unbudgeted', async () => {
    const txClient = {
      budgetPlan: {
        findFirst: vi
          .fn()
          .mockResolvedValueOnce({
            id: 'plan-1',
            startDate: START,
            endDate: END,
            lines: [{ id: 'line-1', plannedAmount: '200000.00' }],
          })
          .mockResolvedValueOnce({
            id: 'plan-1',
            startDate: START,
            endDate: END,
            lines: [],
          })
          .mockResolvedValueOnce(null),
      },
      $executeRaw: vi.fn().mockResolvedValue(1),
      $queryRaw: vi.fn().mockResolvedValue([{ realized: '150000.00' }]),
    }

    const adapter = new PrismaBudgetCheckAdapter(
      txClient as unknown as PrismaService,
    )

    const exceeded = await adapter.checkOutflow({
      transactionDate: TX_DATE,
      fundId: 'fund-spp',
      categoryId: 'cat-out',
      amountCents: 100_000_00n,
      tx: txClient,
    })
    expect(exceeded).toEqual({
      hasActiveBudget: true,
      budgetPlanId: 'plan-1',
      budgetLineId: 'line-1',
      plannedAmountCents: 200_000_00n,
      realizedBeforeCents: 150_000_00n,
      projectedAmountCents: 250_000_00n,
      overageCents: 50_000_00n,
      exceeded: true,
    })
    expect(txClient.$executeRaw).toHaveBeenCalledTimes(1)

    const unbudgeted = await adapter.checkOutflow({
      transactionDate: TX_DATE,
      fundId: 'fund-spp',
      categoryId: 'cat-other',
      amountCents: 100_000_00n,
    })
    expect(unbudgeted.exceeded).toBe(false)
    expect(unbudgeted.hasActiveBudget).toBe(true)
    expect(unbudgeted.budgetLineId).toBeNull()

    const noPlan = await adapter.checkOutflow({
      transactionDate: TX_DATE,
      fundId: 'fund-spp',
      categoryId: 'cat-out',
      amountCents: 100_000_00n,
    })
    expect(noPlan.exceeded).toBe(false)
    expect(noPlan.hasActiveBudget).toBe(false)
  })

  it('PrismaBudgetSummaryAdapter computes active budget absorption and handles absent plan', async () => {
    const prisma = {
      budgetPlan: {
        findFirst: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({
            id: 'plan-1',
            academicYearId: 'ay-1',
            name: 'RAPBM',
            startDate: START,
            endDate: END,
            version: 1,
            status: 'APPROVED',
            approvedBy: 'u-1',
            approvedAt: TX_DATE,
            createdBy: 'u-1',
            createdAt: TX_DATE,
            updatedAt: TX_DATE,
            lines: [
              {
                id: 'line-1',
                budgetPlanId: 'plan-1',
                fundId: 'fund-spp',
                categoryId: 'cat-out',
                plannedAmount: '200000.00',
                note: null,
                createdAt: TX_DATE,
                updatedAt: TX_DATE,
                fund: {
                  code: 'SPP',
                  name: 'SPP',
                  kind: 'OPERATIONAL',
                  restriction: 'UNRESTRICTED',
                  sortOrder: 1,
                },
                category: {
                  code: 'ATK',
                  name: 'ATK',
                  direction: 'OUTFLOW',
                },
              },
            ],
          }),
      },
      $queryRaw: vi.fn().mockResolvedValue([
        {
          fund_id: 'fund-spp',
          fund_code: 'SPP',
          fund_name: 'SPP',
          fund_kind: 'OPERATIONAL',
          fund_restriction: 'UNRESTRICTED',
          category_id: 'cat-out',
          category_code: 'ATK',
          category_name: 'ATK',
          category_direction: 'OUTFLOW',
          inflow_realized: '0.00',
          outflow_realized: '250000.00',
        },
      ]),
    } as unknown as PrismaService

    const adapter = new PrismaBudgetSummaryAdapter(prisma)

    await expect(adapter.getActiveSummary(TX_DATE)).resolves.toEqual({
      activeBudgetPlanId: null,
      activeBudgetAbsorptionPercent: null,
      overBudgetCategoriesCount: 0,
    })

    await expect(adapter.getActiveSummary(TX_DATE)).resolves.toEqual({
      activeBudgetPlanId: 'plan-1',
      activeBudgetAbsorptionPercent: 125,
      overBudgetCategoriesCount: 1,
    })
  })
})
