import type { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  JOURNAL_SORT_KEYS,
  type JournalSortKey,
  type SortOrder,
} from '../../../domain/repositories/journal.repository.js'
import { PrismaJournalRepository } from './prisma-journal.repository.js'

const ENTRY_DATE = new Date('2026-12-04T00:00:00.000Z')
const CREATED_AT = new Date('2026-12-04T02:00:00.000Z')

function createFakePrisma(options?: {
  total?: number
  findUniqueResult?: unknown
}) {
  const defaultRow = {
    id: 'entry-1',
    entryNumber: 'JU-202612-0001',
    entryDate: ENTRY_DATE,
    description: 'Manual entry',
    sourceType: 'MANUAL_ADJUSTMENT' as const,
    sourceId: null,
    sourceRef: null,
    status: 'POSTED' as const,
    reversesEntryId: null,
    reversedByEntryId: null,
    createdBy: 'actor-1',
    createdAt: CREATED_AT,
    lines: [
      {
        id: 'line-1',
        journalEntryId: 'entry-1',
        lineOrder: 1,
        accountId: 'acc-1',
        fundId: 'fund-1',
        categoryId: null,
        debit: { toString: () => '250000.50' },
        credit: { toString: () => '0.00' },
        memo: 'debit memo',
      },
      {
        id: 'line-2',
        journalEntryId: 'entry-1',
        lineOrder: 2,
        accountId: 'acc-2',
        fundId: 'fund-1',
        categoryId: null,
        debit: { toString: () => '0.00' },
        credit: { toString: () => '250000.50' },
        memo: null,
      },
    ],
  }

  const journalEntry = {
    findMany: vi.fn().mockResolvedValue([defaultRow]),
    count: vi.fn().mockResolvedValue(options?.total ?? 25),
    findUnique: vi
      .fn()
      .mockResolvedValue(
        options?.findUniqueResult !== undefined
          ? options.findUniqueResult
          : defaultRow,
      ),
  }

  return {
    prisma: { journalEntry } as unknown as PrismaService,
    journalEntry,
  }
}

describe('PrismaJournalRepository', () => {
  it.each<[JournalSortKey, SortOrder]>([
    ['entryDate', 'asc'],
    ['entryDate', 'desc'],
    ['entryNumber', 'asc'],
    ['entryNumber', 'desc'],
    ['createdAt', 'asc'],
    ['createdAt', 'desc'],
  ])(
    'appends id as secondary sort key for sortBy=%s and sortOrder=%s',
    async (sortBy, sortOrder) => {
      expect(JOURNAL_SORT_KEYS).toContain(sortBy)
      const { prisma, journalEntry } = createFakePrisma()
      const repo = new PrismaJournalRepository(prisma)

      await repo.findPaginated({
        page: 2,
        limit: 10,
        sortBy,
        sortOrder,
      })

      expect(journalEntry.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
        skip: 10,
        take: 10,
        include: { lines: { orderBy: { lineOrder: 'asc' } } },
      })
    },
  )

  it('builds date range (gte/lt), sourceType, status, fundId/accountId filters and maps pagination meta', async () => {
    const { prisma, journalEntry } = createFakePrisma({ total: 21 })
    const repo = new PrismaJournalRepository(prisma)

    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    const toDate = new Date('2026-12-31T00:00:00.000Z')

    const result = await repo.findPaginated({
      page: 2,
      limit: 10,
      sortBy: 'entryDate',
      sortOrder: 'desc',
      fromDate,
      toDate,
      sourceType: 'OPENING_BALANCE',
      status: 'POSTED',
      fundId: 'fund-1',
      accountId: 'acc-1',
    })

    expect(journalEntry.findMany).toHaveBeenCalledWith({
      where: {
        sourceType: 'OPENING_BALANCE',
        status: 'POSTED',
        entryDate: {
          gte: fromDate,
          lt: new Date('2027-01-01T00:00:00.000Z'),
        },
        lines: {
          some: {
            fundId: 'fund-1',
            accountId: 'acc-1',
          },
        },
      },
      orderBy: [{ entryDate: 'desc' }, { id: 'desc' }],
      skip: 10,
      take: 10,
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(journalEntry.count).toHaveBeenCalledWith({
      where: {
        sourceType: 'OPENING_BALANCE',
        status: 'POSTED',
        entryDate: {
          gte: fromDate,
          lt: new Date('2027-01-01T00:00:00.000Z'),
        },
        lines: {
          some: {
            fundId: 'fund-1',
            accountId: 'acc-1',
          },
        },
      },
    })
    expect(result.meta).toEqual({
      page: 2,
      limit: 10,
      total: 21,
      totalPages: 3,
    })
    expect(result.data[0].lines[0].debitCents).toBe(250_000_50n)
    expect(result.data[0].lines[1].creditCents).toBe(250_000_50n)
  })

  it('finds a single entry by id with ordered lines and returns null when missing', async () => {
    const found = createFakePrisma()
    const repo = new PrismaJournalRepository(found.prisma)
    const entry = await repo.findById('entry-1')

    expect(found.journalEntry.findUnique).toHaveBeenCalledWith({
      where: { id: 'entry-1' },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    expect(entry?.entryNumber).toBe('JU-202612-0001')

    const missing = createFakePrisma({ findUniqueResult: null })
    const missingRepo = new PrismaJournalRepository(missing.prisma)
    expect(await missingRepo.findById('missing')).toBeNull()
  })
})
