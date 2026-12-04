import type { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  TRANSFER_SORT_KEYS,
  type SortOrder,
  type TransferSortKey,
} from '../../../domain/repositories/transfer-query.types.js'
import { PrismaCashTransferRepository } from './prisma-cash-transfer.repository.js'
import { PrismaFundTransferRepository } from './prisma-fund-transfer.repository.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

describe('PrismaCashTransferRepository & PrismaFundTransferRepository', () => {
  it.each<[TransferSortKey, SortOrder]>([
    ['transferDate', 'asc'],
    ['transferDate', 'desc'],
    ['documentNumber', 'asc'],
    ['amount', 'desc'],
    ['createdAt', 'asc'],
  ])(
    'appends id as secondary sort key for sortBy=%s and sortOrder=%s',
    async (sortBy, sortOrder) => {
      expect(TRANSFER_SORT_KEYS).toContain(sortBy)
      const cashRow = {
        id: 'ct-1',
        documentNumber: 'KT-202612-0001',
        transferDate: NOW,
        fromCashAccountId: 'c1',
        toCashAccountId: 'c2',
        fundId: 'f1',
        amount: { toString: () => '250000.00' },
        description: 'Setor',
        status: 'POSTED' as const,
        createdBy: 'actor-1',
        voidReason: null,
        journalEntryId: 'j-1',
        createdAt: NOW,
        updatedAt: NOW,
      }
      const fundRow = {
        id: 'ft-1',
        documentNumber: 'KT-202612-0002',
        transferDate: NOW,
        cashAccountId: 'c1',
        fromFundId: 'f1',
        toFundId: 'f2',
        amount: { toString: () => '150000.00' },
        description: 'Subsidi',
        status: 'POSTED' as const,
        createdBy: 'actor-1',
        voidReason: null,
        journalEntryId: 'j-2',
        createdAt: NOW,
        updatedAt: NOW,
      }
      const cashTransfer = {
        findMany: vi.fn().mockResolvedValue([cashRow]),
        count: vi.fn().mockResolvedValue(1),
      }
      const fundTransfer = {
        findMany: vi.fn().mockResolvedValue([fundRow]),
        count: vi.fn().mockResolvedValue(1),
      }
      const prisma = { cashTransfer, fundTransfer } as unknown as PrismaService

      const cashRes = await new PrismaCashTransferRepository(
        prisma,
      ).findPaginated({
        page: 1,
        limit: 10,
        sortBy,
        sortOrder,
      })
      expect(cashTransfer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
        }),
      )
      expect(cashRes.data[0].amountCents).toBe(250_000_00n)

      const fundRes = await new PrismaFundTransferRepository(
        prisma,
      ).findPaginated({
        page: 1,
        limit: 10,
        sortBy,
        sortOrder,
      })
      expect(fundTransfer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
        }),
      )
      expect(fundRes.data[0].amountCents).toBe(150_000_00n)
    },
  )

  it('builds gte/lt date bounds, status, and OR filters for cashAccountId and fundId', async () => {
    const cashTransfer = {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    }
    const fundTransfer = {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    }
    const prisma = { cashTransfer, fundTransfer } as unknown as PrismaService
    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    const toDate = new Date('2026-12-31T00:00:00.000Z')

    await new PrismaCashTransferRepository(prisma).findPaginated({
      page: 2,
      limit: 10,
      sortBy: 'transferDate',
      sortOrder: 'desc',
      fromDate,
      toDate,
      status: 'POSTED',
      cashAccountId: 'cash-1',
      fundId: 'fund-1',
    })
    expect(cashTransfer.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'POSTED',
          fundId: 'fund-1',
          OR: [{ fromCashAccountId: 'cash-1' }, { toCashAccountId: 'cash-1' }],
          transferDate: {
            gte: fromDate,
            lt: new Date('2027-01-01T00:00:00.000Z'),
          },
        },
        skip: 10,
        take: 10,
      }),
    )

    await new PrismaFundTransferRepository(prisma).findPaginated({
      page: 1,
      limit: 5,
      sortBy: 'transferDate',
      sortOrder: 'desc',
      fromDate,
      toDate,
      status: 'VOIDED',
      cashAccountId: 'cash-1',
      fundId: 'fund-2',
    })
    expect(fundTransfer.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'VOIDED',
          cashAccountId: 'cash-1',
          OR: [{ fromFundId: 'fund-2' }, { toFundId: 'fund-2' }],
          transferDate: {
            gte: fromDate,
            lt: new Date('2027-01-01T00:00:00.000Z'),
          },
        },
        skip: 0,
        take: 5,
      }),
    )
  })
})
