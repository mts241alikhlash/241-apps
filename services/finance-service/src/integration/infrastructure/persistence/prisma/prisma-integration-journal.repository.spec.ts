import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { PrismaIntegrationJournalRepository } from './prisma-integration-journal.repository.js'

describe('PrismaIntegrationJournalRepository', () => {
  it('short-circuits empty sourceRefs without querying prisma', async () => {
    const findMany = vi.fn()
    const prisma = { journalEntry: { findMany } } as unknown as PrismaService
    const repo = new PrismaIntegrationJournalRepository(prisma)

    const rows = await repo.findPostedBySourceRefs('PAYROLL_IMPORT', [])

    expect(rows).toEqual([])
    expect(findMany).not.toHaveBeenCalled()
  })

  it('aggregates algebraic cashNetOutflowCents across cash COA lines and acquires period advisory lock', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'journal-1',
        entryNumber: 'KK-202612-0001',
        sourceId: 'run-1',
        sourceRef: 'PAYROLL_RUN:run-1',
        lines: [
          {
            debit: { toString: () => '147000000.00' },
            credit: { toString: () => '0.00' },
            account: { code: '5101', cashAccount: null },
          },
          {
            debit: { toString: () => '0.00' },
            credit: { toString: () => '147000000.00' },
            account: { code: '1101', cashAccount: { id: 'cash-1' } },
          },
        ],
      },
      {
        id: 'journal-2',
        entryNumber: 'KM-202612-0001',
        sourceId: 'run-2',
        sourceRef: 'PAYROLL_RUN:run-2',
        lines: [
          {
            debit: { toString: () => '200000.00' },
            credit: { toString: () => '0.00' },
            account: { code: '1101', cashAccount: { id: 'cash-1' } },
          },
          {
            debit: { toString: () => '0.00' },
            credit: { toString: () => '200000.00' },
            account: { code: '5101', cashAccount: null },
          },
        ],
      },
    ])
    const prisma = { journalEntry: { findMany } } as unknown as PrismaService
    const repo = new PrismaIntegrationJournalRepository(prisma)

    const rows = await repo.findPostedBySourceRefs('PAYROLL_IMPORT', [
      'PAYROLL_RUN:run-1',
      'PAYROLL_RUN:run-2',
      'PAYROLL_RUN:run-1',
    ])

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sourceType: 'PAYROLL_IMPORT',
          status: 'POSTED',
          sourceRef: { in: ['PAYROLL_RUN:run-1', 'PAYROLL_RUN:run-2'] },
        },
      }),
    )
    expect(rows).toEqual([
      {
        id: 'journal-1',
        entryNumber: 'KK-202612-0001',
        sourceId: 'run-1',
        sourceRef: 'PAYROLL_RUN:run-1',
        cashNetOutflowCents: 147_000_000_00n,
      },
      {
        id: 'journal-2',
        entryNumber: 'KM-202612-0001',
        sourceId: 'run-2',
        sourceRef: 'PAYROLL_RUN:run-2',
        cashNetOutflowCents: -200_000_00n,
      },
    ])

    const executeRaw = vi.fn().mockResolvedValue(1)
    await repo.acquirePayrollPeriodLock(2026, 11, {
      $executeRaw: executeRaw,
    })
    expect(executeRaw).toHaveBeenCalledTimes(1)
  })
})
