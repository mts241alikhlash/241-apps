import { ConflictException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import { setCategorySequenceOffset } from './letter-category.writer.js'
import { PrismaLetterCategoryRepository } from './prisma-letter-category.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'

function p2025(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })
}

function p2002(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
  })
}

function makeCategoryRow(
  overrides?: Partial<{
    id: string
    code: string
    isActive: boolean
    deletedAt: Date | null
  }>,
) {
  return {
    id: CATEGORY_ID,
    name: 'Tugas',
    code: 'STug',
    defaultLayout: 'FORMAL_LETTER' as const,
    numberPattern: null,
    sequencePadding: 3,
    description: null,
    isActive: true,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  }
}

describe('PrismaLetterCategoryRepository', () => {
  it('executes atomic SQL upsert for allocateNextSequence on supplied transaction', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ last_number: 23 }])
    const prisma = {} as unknown as PrismaService
    const repo = new PrismaLetterCategoryRepository(prisma)

    const next = await repo.allocateNextSequence(
      { $queryRaw: queryRaw },
      CATEGORY_ID,
      2026,
    )

    expect(next).toBe(23)
    expect(queryRaw).toHaveBeenCalledTimes(1)
    const sql = (queryRaw.mock.calls[0][0] as readonly string[]).join('?')
    expect(sql).toContain('INSERT INTO "letter_sequence_counters"')
    expect(sql).toContain('ON CONFLICT ("category_id", "year")')
    expect(sql).toContain('DO UPDATE SET "last_number"')
    expect(sql).toContain('RETURNING "last_number"')
  })

  it('filters deletedAt null and maps P2025/P2002 on update and softDelete', async () => {
    const update = vi
      .fn()
      .mockRejectedValueOnce(p2025())
      .mockRejectedValueOnce(p2002())
      .mockRejectedValueOnce(p2025())
    const findActive = vi.fn().mockResolvedValue(null)

    const prisma = {
      letterCategory: {
        findFirst: findActive,
        update,
      },
    } as unknown as PrismaService

    const repo = new PrismaLetterCategoryRepository(prisma)

    await repo.findActiveByCode('STug')
    expect(findActive).toHaveBeenCalledWith({
      where: { code: 'STug', deletedAt: null },
    })

    await expect(
      repo.update('missing', { name: 'Baru' }),
    ).rejects.toBeInstanceOf(NotFoundException)
    expect(update).toHaveBeenNthCalledWith(1, {
      where: { id: 'missing', deletedAt: null },
      data: { name: 'Baru' },
    })

    await expect(
      repo.update(CATEGORY_ID, { code: 'SKet' }),
    ).rejects.toBeInstanceOf(ConflictException)

    await expect(repo.softDelete('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    )
    expect(update).toHaveBeenNthCalledWith(3, {
      where: { id: 'missing', deletedAt: null },
      data: { deletedAt: expect.any(Date), isActive: false },
    })
  })

  it('guards setSequenceOffset inside transaction using atomic $queryRaw upsert and findMaxUsedSequence', async () => {
    const aggregate = vi
      .fn()
      .mockResolvedValueOnce({ _max: { sequenceNumber: 22 } })
      .mockResolvedValueOnce({ _max: { sequenceNumber: 15 } })
      .mockResolvedValueOnce({ _max: { sequenceNumber: 15 } })
      .mockResolvedValueOnce({ _max: { sequenceNumber: 15 } })
      .mockResolvedValueOnce({ _max: { sequenceNumber: 15 } })
    const queryRaw = vi.fn().mockResolvedValue([
      {
        id: 'counter-1',
        categoryId: CATEGORY_ID,
        year: 2026,
        lastNumber: 20,
      },
    ])
    const findFirst = vi.fn().mockResolvedValue(makeCategoryRow())

    const tx = {
      letterCategory: { findFirst },
      outgoingLetter: { aggregate },
      $queryRaw: queryRaw,
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService

    const repo = new PrismaLetterCategoryRepository(prisma)

    await expect(
      repo.setSequenceOffset(CATEGORY_ID, 2026, 10),
    ).rejects.toBeInstanceOf(ConflictException)
    expect(queryRaw).not.toHaveBeenCalled()
    expect(aggregate).toHaveBeenCalledWith({
      where: {
        categoryId: CATEGORY_ID,
        letterYear: 2026,
        sequenceNumber: { not: null },
        status: { in: ['RESERVED', 'ISSUED', 'VOID'] },
      },
      _max: { sequenceNumber: true },
    })

    const saved = await repo.setSequenceOffset(CATEGORY_ID, 2026, 20)
    expect(saved).toBe(20)
    expect(queryRaw).toHaveBeenCalledTimes(1)
    const sql = (queryRaw.mock.calls[0][0] as readonly string[]).join('?')
    expect(sql).toContain('INSERT INTO "letter_sequence_counters"')
    expect(sql).toContain('ON CONFLICT ("category_id", "year")')
    expect(sql).toContain(
      'DO UPDATE SET "last_number" = EXCLUDED."last_number"',
    )
    expect(sql).toContain(
      'RETURNING "id", "category_id" AS "categoryId", "year", "last_number" AS "lastNumber"',
    )

    const record = await setCategorySequenceOffset(
      prisma,
      CATEGORY_ID,
      2026,
      20,
    )
    expect(record).toEqual({
      categoryId: CATEGORY_ID,
      year: 2026,
      lastNumber: 20,
    })
  })
})
