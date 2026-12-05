import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { PrismaDashboardQueryRepository } from './prisma-dashboard-query.repository.js'

const FROM_DATE = new Date('2026-01-01T00:00:00.000Z')
const TO_EXCLUSIVE_DATE = new Date('2027-01-01T00:00:00.000Z')

describe('PrismaDashboardQueryRepository', () => {
  it('routes negative PAYROLL_IMPORT 4109 recovery into inflow via resolved category direction and maps BigInt cents', async () => {
    const queryRaw = vi.fn().mockResolvedValue([
      {
        month: '2026-12',
        inflow: '2200000.00',
        outflow: '1000000.00',
      },
    ])
    const prisma = {
      $queryRaw: queryRaw,
      cashTransaction: { count: vi.fn().mockResolvedValue(3) },
    } as unknown as PrismaService

    const repo = new PrismaDashboardQueryRepository(prisma)

    await expect(repo.getPendingApprovalCount()).resolves.toBe(3)

    const rows = await repo.getMonthlyCashFlows(FROM_DATE, TO_EXCLUSIVE_DATE)

    expect(rows).toEqual([
      {
        month: '2026-12',
        inflowCents: 2_200_000_00n,
        outflowCents: 1_000_000_00n,
      },
    ])

    const [templateStrings] = queryRaw.mock.calls[0] as [TemplateStringsArray]
    const sql = templateStrings.join(' ').replace(/\s+/g, ' ')
    expect(sql).toContain(
      'LEFT JOIN transaction_categories tc ON tc.id = cl.category_id',
    )
    expect(sql).toContain('jl2.category_id')
    expect(sql).toContain(
      "cl.effective_source_type = 'PAYROLL_IMPORT' AND tc.direction = 'INFLOW'",
    )
    expect(sql).toContain(
      "cl.effective_source_type = 'PAYROLL_IMPORT' AND (tc.direction IS NULL OR tc.direction = 'OUTFLOW')",
    )
  })
})
