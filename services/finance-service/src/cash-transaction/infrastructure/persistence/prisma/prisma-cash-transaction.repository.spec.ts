import type { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  CASH_TRANSACTION_SORT_KEYS,
  type CashTransactionSortKey,
  type SortOrder,
} from '../../../domain/repositories/cash-transaction.repository.js'
import { PrismaCashTransactionRepository } from './prisma-cash-transaction.repository.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

function createFakePrisma(total = 15) {
  const row = {
    id: 'tx-1',
    documentNumber: 'KM-202612-0001',
    direction: 'INFLOW' as const,
    transactionDate: NOW,
    cashAccountId: 'cash-1',
    fundId: 'fund-1',
    categoryId: 'cat-1',
    amount: { toString: () => '150000.00' },
    description: 'Infaq',
    counterparty: null,
    proofFileId: null,
    proofFile: null,
    status: 'APPROVED' as const,
    budgetWarningConfirmed: false,
    createdBy: 'actor-1',
    submittedAt: null,
    approvedBy: 'actor-1',
    approvedAt: NOW,
    rejectionReason: null,
    voidReason: null,
    journalEntryId: 'j-1',
    createdAt: NOW,
    updatedAt: NOW,
  }

  const cashTransaction = {
    findMany: vi.fn().mockResolvedValue([row]),
    count: vi.fn().mockResolvedValue(total),
    findUnique: vi.fn().mockResolvedValue(row),
  }

  return {
    prisma: { cashTransaction } as unknown as PrismaService,
    cashTransaction,
  }
}

describe('PrismaCashTransactionRepository', () => {
  it.each<[CashTransactionSortKey, SortOrder]>([
    ['transactionDate', 'asc'],
    ['transactionDate', 'desc'],
    ['documentNumber', 'asc'],
    ['documentNumber', 'desc'],
    ['amount', 'asc'],
    ['amount', 'desc'],
    ['createdAt', 'asc'],
    ['createdAt', 'desc'],
  ])(
    'appends id as secondary sort key for sortBy=%s and sortOrder=%s',
    async (sortBy, sortOrder) => {
      expect(CASH_TRANSACTION_SORT_KEYS).toContain(sortBy)
      const { prisma, cashTransaction } = createFakePrisma()
      const repo = new PrismaCashTransactionRepository(prisma)

      await repo.findPaginated({
        page: 1,
        limit: 10,
        sortBy,
        sortOrder,
      })

      expect(cashTransaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
          include: { proofFile: true },
        }),
      )
    },
  )

  it('builds gte/lt date bounds and maps Decimal amount to bigint cents', async () => {
    const { prisma, cashTransaction } = createFakePrisma(21)
    const repo = new PrismaCashTransactionRepository(prisma)
    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    const toDate = new Date('2026-12-31T00:00:00.000Z')

    const res = await repo.findPaginated({
      page: 2,
      limit: 10,
      sortBy: 'transactionDate',
      sortOrder: 'desc',
      fromDate,
      toDate,
      direction: 'INFLOW',
      status: 'APPROVED',
      fundId: 'fund-1',
      search: 'infaq',
    })

    expect(cashTransaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          direction: 'INFLOW',
          status: 'APPROVED',
          fundId: 'fund-1',
          transactionDate: {
            gte: fromDate,
            lt: new Date('2027-01-01T00:00:00.000Z'),
          },
        }),
      }),
    )
    expect(res.data[0].amountCents).toBe(150_000_00n)
    expect(res.meta).toEqual({
      page: 2,
      limit: 10,
      total: 21,
      totalPages: 3,
    })
  })
})
