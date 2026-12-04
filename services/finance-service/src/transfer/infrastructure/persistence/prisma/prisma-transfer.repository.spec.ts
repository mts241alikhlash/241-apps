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
})
