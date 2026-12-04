import { ConflictException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import { PrismaFiscalPeriodRepository } from './prisma-fiscal-period.repository.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

function createFakePrisma(options?: {
  existingPeriod?: {
    id: string
    year: number
    month: number
    status: 'OPEN' | 'CLOSED'
    closedBy: string | null
    closedAt: Date | null
    reopenReason: string | null
    reopenedBy: string | null
    reopenedAt: Date | null
    createdAt: Date
    updatedAt: Date
  } | null
  pendingCount?: number
}) {
  const lockCalls: string[] = []
  const tx = {
    $executeRaw: vi.fn(
      (strings: TemplateStringsArray, ...values: unknown[]) => {
        if (strings.join('?').includes('pg_advisory_xact_lock')) {
          lockCalls.push(String(values[0]))
        }
        return Promise.resolve(1)
      },
    ),
    fiscalPeriod: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(options?.existingPeriod ?? null),
      create: vi
        .fn()
        .mockImplementation((args: { data: Record<string, unknown> }) =>
          Promise.resolve({
            ...args.data,
            reopenReason: null,
            reopenedBy: null,
            reopenedAt: null,
            createdAt: new Date('2026-12-01T00:00:00.000Z'),
            updatedAt: new Date('2026-12-31T00:00:00.000Z'),
          }),
        ),
      update: vi
        .fn()
        .mockImplementation((args: { data: Record<string, unknown> }) =>
          Promise.resolve({
            ...(options?.existingPeriod ?? {}),
            ...args.data,
            updatedAt: new Date('2026-12-31T00:00:00.000Z'),
          }),
        ),
    },
    cashTransaction: {
      count: vi.fn().mockResolvedValue(options?.pendingCount ?? 0),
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

describe('PrismaFiscalPeriodRepository', () => {
  it('queries periods with year filter and descending order', async () => {
    const { prisma, tx } = createFakePrisma()
    const repo = new PrismaFiscalPeriodRepository(prisma)

    await repo.findAll(2026)

    expect(tx.fiscalPeriod.findMany).toHaveBeenCalledWith({
      where: { year: 2026 },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    })
  })

  it('rejects closing when PENDING_APPROVAL transactions exist in the month', async () => {
    const { prisma, tx, lockCalls } = createFakePrisma({ pendingCount: 2 })
    const repo = new PrismaFiscalPeriodRepository(prisma)

    await expect(
      repo.close({ year: 2026, month: 12, actorId: ACTOR_ID }),
    ).rejects.toMatchObject({ code: 'PENDING_APPROVAL_EXISTS' })

    expect(lockCalls).toEqual(['period:2026-12'])
    expect(tx.cashTransaction.count).toHaveBeenCalledWith({
      where: {
        status: 'PENDING_APPROVAL',
        transactionDate: {
          gte: new Date(Date.UTC(2026, 11, 1)),
          lt: new Date(Date.UTC(2027, 0, 1)),
        },
      },
    })
  })

  it('rejects closing an already CLOSED period with PERIOD_CLOSED', async () => {
    const { prisma } = createFakePrisma({
      existingPeriod: {
        id: 'p-1',
        year: 2026,
        month: 12,
        status: 'CLOSED',
        closedBy: ACTOR_ID,
        closedAt: new Date('2026-12-31T00:00:00.000Z'),
        reopenReason: null,
        reopenedBy: null,
        reopenedAt: null,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        updatedAt: new Date('2026-12-31T00:00:00.000Z'),
      },
    })
    const repo = new PrismaFiscalPeriodRepository(prisma)

    await expect(
      repo.close({ year: 2026, month: 12, actorId: ACTOR_ID }),
    ).rejects.toBeInstanceOf(ApiConflictException)
  })

  it('rejects reopening a missing or already OPEN period', async () => {
    const missing = createFakePrisma({ existingPeriod: null })
    const repoMissing = new PrismaFiscalPeriodRepository(missing.prisma)
    await expect(
      repoMissing.reopen({
        year: 2026,
        month: 12,
        reopenReason: 'Fix',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    const open = createFakePrisma({
      existingPeriod: {
        id: 'p-1',
        year: 2026,
        month: 12,
        status: 'OPEN',
        closedBy: null,
        closedAt: null,
        reopenReason: null,
        reopenedBy: null,
        reopenedAt: null,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    })
    const repoOpen = new PrismaFiscalPeriodRepository(open.prisma)
    await expect(
      repoOpen.reopen({
        year: 2026,
        month: 12,
        reopenReason: 'Fix',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
  })
})
