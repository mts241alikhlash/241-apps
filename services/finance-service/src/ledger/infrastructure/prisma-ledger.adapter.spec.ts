import { BadRequestException } from '@nestjs/common'
import { Prisma } from '../../generated/prisma/client.js'
import {
  ApiBadRequestException,
  ApiConflictException,
} from '../../core/filters/api-exception.js'
import type { PrismaService } from '../../core/database/prisma.service.js'
import { PrismaLedgerAdapter } from './prisma-ledger.adapter.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CASH_ACC_ID = '22222222-2222-4222-8222-222222222201'
const CASH_COA_ID = '33333333-3333-4333-8333-333333331101'
const EXP_COA_ID = '33333333-3333-4333-8333-333333335106'
const REV_COA_ID = '33333333-3333-4333-8333-333333334101'
const FUND_A_ID = '44444444-4444-4444-8444-444444444402'
const FUND_B_ID = '44444444-4444-4444-8444-444444444401'

function createFakePrisma(options?: {
  periodStatus?: 'OPEN' | 'CLOSED'
  cashBalance?: string
  fundBalances?: Record<string, string>
  existingSourceRef?: boolean
  accountRows?: {
    id: string
    isPosting: boolean
    isActive: boolean
    deletedAt?: Date | null
    cashAccount: { id: string; deletedAt: Date | null } | null
  }[]
  existingEntry?: {
    id: string
    entryNumber: string
    entryDate: Date
    description: string
    sourceType: 'CASH_INFLOW' | 'REVERSAL'
    sourceId: string | null
    sourceRef: string | null
    status: 'POSTED' | 'REVERSED'
    createdBy: string
    createdAt: Date
    lines: {
      id: string
      lineOrder: number
      accountId: string
      fundId: string | null
      categoryId: string | null
      debit: { toString: () => string }
      credit: { toString: () => string }
      memo: string | null
    }[]
  }
}) {
  const lockCalls: string[] = []
  let seqCounter = 0

  const tx = {
    $executeRaw: vi.fn(
      (strings: TemplateStringsArray, ...values: unknown[]) => {
        const sql = strings.join('?')
        if (sql.includes('pg_advisory_xact_lock')) {
          lockCalls.push(String(values[0]))
        }
        return Promise.resolve(1)
      },
    ),
    $queryRaw: vi.fn((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join('?')
      if (sql.includes('INSERT INTO "document_sequences"')) {
        seqCounter += 1
        return Promise.resolve([{ last_value: seqCounter }])
      }
      if (sql.includes('SELECT ca.id AS cash_account_id')) {
        return Promise.resolve([
          {
            cash_account_id: CASH_ACC_ID,
            balance: options?.cashBalance ?? '1000000.00',
          },
        ])
      }
      if (sql.includes('SELECT f.id AS fund_id')) {
        const ids = (values[0] as string[]) ?? []
        return Promise.resolve(
          ids.map((id) => ({
            fund_id: id,
            balance: options?.fundBalances?.[id] ?? '1000000.00',
          })),
        )
      }
      return Promise.resolve([])
    }),
    account: {
      findMany: vi
        .fn()
        .mockImplementation((args: { where?: { deletedAt?: null } }) => {
          const defaultRows = [
            {
              id: CASH_COA_ID,
              isPosting: true,
              isActive: true,
              deletedAt: null,
              cashAccount: { id: CASH_ACC_ID, deletedAt: null },
            },
            {
              id: EXP_COA_ID,
              isPosting: true,
              isActive: true,
              deletedAt: null,
              cashAccount: null,
            },
            {
              id: REV_COA_ID,
              isPosting: true,
              isActive: true,
              deletedAt: null,
              cashAccount: null,
            },
          ]
          const rows = options?.accountRows ?? defaultRows
          if (
            args?.where &&
            'deletedAt' in args.where &&
            args.where.deletedAt === null
          ) {
            return Promise.resolve(rows.filter((row) => row.deletedAt == null))
          }
          return Promise.resolve(rows)
        }),
    },
    fiscalPeriod: {
      upsert: vi.fn().mockResolvedValue({
        id: 'period-1',
        year: 2026,
        month: 12,
        status: options?.periodStatus ?? 'OPEN',
      }),
    },
    journalEntry: {
      findFirst: vi
        .fn()
        .mockResolvedValue(
          options?.existingSourceRef ? { id: 'existing-ref-entry' } : null,
        ),
      findUnique: vi.fn().mockResolvedValue(options?.existingEntry ?? null),
      create: vi
        .fn()
        .mockImplementation((args: { data: Record<string, unknown> }) => {
          const createdLines = (
            args.data.lines as { create: Record<string, unknown>[] }
          ).create
          return Promise.resolve({
            id: 'entry-1',
            entryNumber: args.data.entryNumber,
            entryDate: args.data.entryDate,
            description: args.data.description,
            sourceType: args.data.sourceType,
            sourceId: args.data.sourceId ?? null,
            sourceRef: args.data.sourceRef ?? null,
            status: 'POSTED',
            reversesEntryId: args.data.reversesEntryId ?? null,
            reversedByEntryId: null,
            createdBy: args.data.createdBy,
            createdAt: new Date('2026-12-04T00:00:00.000Z'),
            lines: createdLines.map((line, index) => ({
              id: `line-${index + 1}`,
              lineOrder: line.lineOrder,
              accountId: line.accountId,
              fundId: line.fundId ?? null,
              categoryId: line.categoryId ?? null,
              debit: { toString: () => String(line.debit) },
              credit: { toString: () => String(line.credit) },
              memo: line.memo ?? null,
            })),
          })
        }),
      update: vi.fn().mockResolvedValue({}),
    },
  }

  const prisma = {
    ...tx,
    $transaction: vi.fn((fn: (client: typeof tx) => Promise<unknown>) =>
      fn(tx),
    ),
  }

  return { prisma: prisma as unknown as PrismaService, tx, lockCalls }
}

describe('PrismaLedgerAdapter (unit)', () => {
  it('acquires pg_advisory_xact_lock keys in sorted deterministic order', async () => {
    const { prisma, lockCalls } = createFakePrisma()
    const adapter = new PrismaLedgerAdapter(prisma)

    await adapter.postJournal({
      entryDate: new Date('2026-12-04T00:00:00.000Z'),
      description: 'Transfer across funds',
      sourceType: 'FUND_TRANSFER',
      createdBy: ACTOR_ID,
      lines: [
        {
          accountId: CASH_COA_ID,
          fundId: FUND_A_ID,
          debitCents: 100_000_00n,
          creditCents: 0n,
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_B_ID,
          debitCents: 0n,
          creditCents: 100_000_00n,
        },
      ],
    })

    const expectedOrder = [...lockCalls].sort((a, b) =>
      a < b ? -1 : a > b ? 1 : 0,
    )
    expect(lockCalls).toEqual(expectedOrder)
    expect(lockCalls).toContain(`cash_account:${CASH_ACC_ID}`)
    expect(lockCalls).toContain(`fund:${FUND_A_ID}`)
    expect(lockCalls).toContain(`fund:${FUND_B_ID}`)
    expect(lockCalls).toContain('period:2026-12')
  })

  it('formats atomic document numbers as PREFIX-YYYYMM-0001', async () => {
    const { prisma, tx } = createFakePrisma()
    const adapter = new PrismaLedgerAdapter(prisma)

    const first = await adapter.nextDocumentNumber(
      tx,
      'KM',
      new Date('2026-12-04T00:00:00.000Z'),
    )
    const second = await adapter.nextDocumentNumber(
      tx,
      'JU',
      new Date('2026-08-01T00:00:00.000Z'),
    )

    expect(first).toBe('KM-202612-0001')
    expect(second).toBe('JU-202608-0002')
  })

  it('rejects unbalanced journal lines with 400 UNBALANCED_JOURNAL without locking or upserting period', async () => {
    const { prisma, tx } = createFakePrisma()
    const adapter = new PrismaLedgerAdapter(prisma)

    await expect(
      adapter.postJournal({
        entryDate: new Date('2026-12-04T00:00:00.000Z'),
        description: 'Unbalanced entry',
        sourceType: 'MANUAL_ADJUSTMENT',
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 0n,
            creditCents: 99_99n,
          },
        ],
      }),
    ).rejects.toThrow(ApiBadRequestException)
    expect(tx.$executeRaw).not.toHaveBeenCalled()
    expect(tx.fiscalPeriod.upsert).not.toHaveBeenCalled()
  })

  it('rejects cash COA line missing fundId with 400', async () => {
    const { prisma } = createFakePrisma()
    const adapter = new PrismaLedgerAdapter(prisma)

    await expect(
      adapter.postJournal({
        entryDate: new Date('2026-12-04T00:00:00.000Z'),
        description: 'Missing fundId',
        sourceType: 'CASH_INFLOW',
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: null,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects posting into a CLOSED fiscal period with 409 PERIOD_CLOSED', async () => {
    const { prisma } = createFakePrisma({ periodStatus: 'CLOSED' })
    const adapter = new PrismaLedgerAdapter(prisma)

    await expect(
      adapter.postJournal({
        entryDate: new Date('2026-12-04T00:00:00.000Z'),
        description: 'Closed period',
        sourceType: 'MANUAL_ADJUSTMENT',
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'PERIOD_CLOSED',
    })
  })

  it('rejects duplicate active sourceRef with 409 DUPLICATE_SOURCE_REF', async () => {
    const { prisma } = createFakePrisma({ existingSourceRef: true })
    const adapter = new PrismaLedgerAdapter(prisma)

    await expect(
      adapter.postJournal({
        entryDate: new Date('2026-12-04T00:00:00.000Z'),
        description: 'Duplicate import',
        sourceType: 'ADMISSION_IMPORT',
        sourceRef: 'ADMISSION_PAYMENT:1',
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toMatchObject({
      code: 'DUPLICATE_SOURCE_REF',
    })
  })

  it('rejects outflow when checkBalances fails with 409 INSUFFICIENT_BALANCE', async () => {
    const { prisma } = createFakePrisma({
      cashBalance: '500000.00',
      fundBalances: { [FUND_B_ID]: '500000.00' },
    })
    const adapter = new PrismaLedgerAdapter(prisma)

    await expect(
      adapter.postJournal({
        entryDate: new Date('2026-12-04T00:00:00.000Z'),
        description: 'Spend 700k from 500k balance',
        sourceType: 'CASH_OUTFLOW',
        createdBy: ACTOR_ID,
        checkBalances: true,
        lines: [
          {
            accountId: EXP_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 700_000_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 0n,
            creditCents: 700_000_00n,
          },
        ],
      }),
    ).rejects.toThrow(ApiConflictException)
  })

  it('reverses a posted entry by swapping debit/credit and marking original REVERSED', async () => {
    const { prisma, tx } = createFakePrisma({
      cashBalance: '1000000.00',
      fundBalances: { [FUND_B_ID]: '1000000.00' },
      existingEntry: {
        id: 'orig-1',
        entryNumber: 'KM-202612-0001',
        entryDate: new Date('2026-12-01T00:00:00.000Z'),
        description: 'SPP receipt',
        sourceType: 'CASH_INFLOW',
        sourceId: null,
        sourceRef: null,
        status: 'POSTED',
        createdBy: ACTOR_ID,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        lines: [
          {
            id: 'orig-l1',
            lineOrder: 1,
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            categoryId: null,
            debit: { toString: () => '250000.00' },
            credit: { toString: () => '0.00' },
            memo: 'cash in',
          },
          {
            id: 'orig-l2',
            lineOrder: 2,
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            categoryId: null,
            debit: { toString: () => '0.00' },
            credit: { toString: () => '250000.00' },
            memo: 'rev',
          },
        ],
      },
    })
    const adapter = new PrismaLedgerAdapter(prisma)

    const reversal = await adapter.reverseJournal({
      journalEntryId: 'orig-1',
      reversedBy: ACTOR_ID,
      reversalDate: new Date('2026-12-04T00:00:00.000Z'),
    })

    expect(reversal.sourceType).toBe('REVERSAL')
    expect(reversal.reversesEntryId).toBe('orig-1')
    expect(reversal.lines[0].debitCents).toBe(0n)
    expect(reversal.lines[0].creditCents).toBe(250_000_00n)
    expect(reversal.lines[1].debitCents).toBe(250_000_00n)
    expect(reversal.lines[1].creditCents).toBe(0n)
    expect(tx.journalEntry.update).toHaveBeenCalledWith({
      where: { id: 'orig-1' },
      data: {
        status: 'REVERSED',
        reversedByEntryId: 'entry-1',
      },
    })
  })

  it('allows reversing a posted entry whose COA account is inactive or soft-deleted', async () => {
    const { prisma } = createFakePrisma({
      cashBalance: '1000000.00',
      fundBalances: { [FUND_B_ID]: '1000000.00' },
      accountRows: [
        {
          id: CASH_COA_ID,
          isPosting: true,
          isActive: false,
          deletedAt: new Date('2026-12-02T00:00:00.000Z'),
          cashAccount: { id: CASH_ACC_ID, deletedAt: null },
        },
        {
          id: REV_COA_ID,
          isPosting: true,
          isActive: false,
          deletedAt: new Date('2026-12-02T00:00:00.000Z'),
          cashAccount: null,
        },
      ],
      existingEntry: {
        id: 'orig-inactive',
        entryNumber: 'KM-202612-0009',
        entryDate: new Date('2026-12-01T00:00:00.000Z'),
        description: 'Historical receipt',
        sourceType: 'CASH_INFLOW',
        sourceId: null,
        sourceRef: null,
        status: 'POSTED',
        createdBy: ACTOR_ID,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        lines: [
          {
            id: 'l1',
            lineOrder: 1,
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            categoryId: null,
            debit: { toString: () => '100000.00' },
            credit: { toString: () => '0.00' },
            memo: null,
          },
          {
            id: 'l2',
            lineOrder: 2,
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            categoryId: null,
            debit: { toString: () => '0.00' },
            credit: { toString: () => '100000.00' },
            memo: null,
          },
        ],
      },
    })
    const adapter = new PrismaLedgerAdapter(prisma)

    const reversal = await adapter.reverseJournal({
      journalEntryId: 'orig-inactive',
      reversedBy: ACTOR_ID,
      reversalDate: new Date('2026-12-04T00:00:00.000Z'),
    })

    expect(reversal.sourceType).toBe('REVERSAL')
    expect(reversal.reversesEntryId).toBe('orig-inactive')
  })

  it('still enforces INSUFFICIENT_BALANCE on reversal when linked CashAccount is soft-deleted', async () => {
    const { prisma } = createFakePrisma({
      cashBalance: '50000.00',
      fundBalances: { [FUND_B_ID]: '500000.00' },
      accountRows: [
        {
          id: CASH_COA_ID,
          isPosting: true,
          isActive: true,
          deletedAt: null,
          cashAccount: {
            id: CASH_ACC_ID,
            deletedAt: new Date('2026-12-03T00:00:00.000Z'),
          },
        },
        {
          id: REV_COA_ID,
          isPosting: true,
          isActive: true,
          deletedAt: null,
          cashAccount: null,
        },
      ],
      existingEntry: {
        id: 'orig-deleted-cash',
        entryNumber: 'KM-202612-0010',
        entryDate: new Date('2026-12-01T00:00:00.000Z'),
        description: 'Receipt on deleted cash account',
        sourceType: 'CASH_INFLOW',
        sourceId: null,
        sourceRef: null,
        status: 'POSTED',
        createdBy: ACTOR_ID,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        lines: [
          {
            id: 'l1',
            lineOrder: 1,
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            categoryId: null,
            debit: { toString: () => '100000.00' },
            credit: { toString: () => '0.00' },
            memo: null,
          },
          {
            id: 'l2',
            lineOrder: 2,
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            categoryId: null,
            debit: { toString: () => '0.00' },
            credit: { toString: () => '100000.00' },
            memo: null,
          },
        ],
      },
    })
    const adapter = new PrismaLedgerAdapter(prisma)

    await expect(
      adapter.reverseJournal({
        journalEntryId: 'orig-deleted-cash',
        reversedBy: ACTOR_ID,
        reversalDate: new Date('2026-12-04T00:00:00.000Z'),
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })
  })

  it('rethrows non-sourceRef P2002 collisions instead of mapping to DUPLICATE_SOURCE_REF', async () => {
    const { prisma, tx } = createFakePrisma()
    const p2002EntryNumber = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed on the fields: (`entry_number`)',
      {
        code: 'P2002',
        clientVersion: '7.0.0',
        meta: { target: ['entry_number'] },
      },
    )
    tx.journalEntry.create.mockRejectedValueOnce(p2002EntryNumber)
    const adapter = new PrismaLedgerAdapter(prisma)

    await expect(
      adapter.postJournal({
        entryDate: new Date('2026-12-04T00:00:00.000Z'),
        description: 'With sourceRef colliding on entryNumber',
        sourceType: 'ADMISSION_IMPORT',
        sourceRef: 'ADMISSION_PAYMENT:99',
        createdBy: ACTOR_ID,
        lines: [
          {
            accountId: CASH_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_COA_ID,
            fundId: FUND_B_ID,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
      }),
    ).rejects.toBe(p2002EntryNumber)
  })
})
