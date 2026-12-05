import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { readAllSavingsAccountsWithTotals } from './prisma-savings.reader.js'

const NOW = new Date('2026-12-10T00:00:00.000Z')

describe('readAllSavingsAccountsWithTotals', () => {
  it('filters POSTED transactions up to asOfDate (exclusive next day), computes historical balance, and omits zero-activity accounts', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'acc-1',
        userId: 'user-1',
        currentBalance: { toString: () => '999000.00' },
        isActive: true,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: 'acc-future-only',
        userId: 'user-2',
        currentBalance: { toString: () => '500000.00' },
        isActive: true,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ])
    const groupBy = vi.fn().mockResolvedValue([
      {
        savingsAccountId: 'acc-1',
        type: 'OPENING_BALANCE',
        _sum: { amount: { toString: () => '300000.00' } },
      },
      {
        savingsAccountId: 'acc-1',
        type: 'DEPOSIT',
        _sum: { amount: { toString: () => '100000.00' } },
      },
      {
        savingsAccountId: 'acc-1',
        type: 'WITHDRAWAL',
        _sum: { amount: { toString: () => '75000.00' } },
      },
    ])

    const prisma = {
      studentSavingsAccount: { findMany },
      studentSavingsTransaction: { groupBy },
    } as unknown as PrismaService

    const asOfDate = new Date('2026-12-05T00:00:00.000Z')
    const results = await readAllSavingsAccountsWithTotals(prisma, { asOfDate })

    expect(groupBy).toHaveBeenCalledWith({
      by: ['savingsAccountId', 'type'],
      where: {
        savingsAccountId: { in: ['acc-1', 'acc-future-only'] },
        status: 'POSTED',
        transactionDate: { lt: new Date('2026-12-06T00:00:00.000Z') },
      },
      _sum: { amount: true },
    })

    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({
      id: 'acc-1',
      totalDepositsCents: 400_000_00n,
      totalWithdrawalsCents: 75_000_00n,
      currentBalanceCents: 325_000_00n,
    })
  })
})
