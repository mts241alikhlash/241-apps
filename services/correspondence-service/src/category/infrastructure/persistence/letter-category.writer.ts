import { ConflictException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import type { CategorySequenceRecord } from '../../domain/entities/letter-category.entity.js'

interface SequenceCounterSqlRow {
  id: string
  categoryId: string
  year: number
  lastNumber: number
}

export function isPrismaKnownError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  )
}

export async function findMaxUsedSequenceWithClient(
  client: PrismaService | Prisma.TransactionClient,
  categoryId: string,
  year: number,
): Promise<number> {
  const aggregate = await client.outgoingLetter.aggregate({
    where: {
      categoryId,
      letterYear: year,
      sequenceNumber: { not: null },
      status: { in: ['RESERVED', 'ISSUED', 'VOID'] },
    },
    _max: { sequenceNumber: true },
  })
  return aggregate._max.sequenceNumber ?? 0
}

async function assertSequenceNotBelowMaxUsed(
  client: PrismaService | Prisma.TransactionClient,
  categoryId: string,
  year: number,
  lastNumber: number,
): Promise<void> {
  const maxUsed = await findMaxUsedSequenceWithClient(client, categoryId, year)
  if (lastNumber < maxUsed) {
    throw new ConflictException(
      `Nomor urut (${lastNumber}) tidak boleh lebih kecil dari nomor terpakai tertinggi (${maxUsed})`,
    )
  }
}

export async function allocateCategorySequence(
  tx: Prisma.TransactionClient,
  categoryId: string,
  year: number,
): Promise<number> {
  try {
    const rows = await tx.$queryRaw<{ last_number: number }[]>`
      INSERT INTO "letter_sequence_counters" ("id", "category_id", "year", "last_number")
      VALUES (gen_random_uuid(), ${categoryId}::uuid, ${year}, 1)
      ON CONFLICT ("category_id", "year")
      DO UPDATE SET "last_number" = "letter_sequence_counters"."last_number" + 1
      RETURNING "last_number"
    `
    const next = rows[0]?.last_number
    if (next === undefined) {
      throw new Error(
        `Failed to allocate sequence number for category ${categoryId} (${year})`,
      )
    }
    return Number(next)
  } catch (error: unknown) {
    if (isPrismaKnownError(error, 'P2003')) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }
    throw error
  }
}

export async function setCategorySequenceOffset(
  prisma: PrismaService,
  categoryId: string,
  year: number,
  lastNumber: number,
): Promise<CategorySequenceRecord> {
  return prisma.$transaction(async (tx) => {
    const category = await tx.letterCategory.findFirst({
      where: { id: categoryId, deletedAt: null },
    })
    if (!category) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    await assertSequenceNotBelowMaxUsed(tx, categoryId, year, lastNumber)

    const rows = await tx.$queryRaw<SequenceCounterSqlRow[]>`
      INSERT INTO "letter_sequence_counters" ("id", "category_id", "year", "last_number")
      VALUES (gen_random_uuid(), ${categoryId}::uuid, ${year}, ${lastNumber})
      ON CONFLICT ("category_id", "year")
      DO UPDATE SET "last_number" = EXCLUDED."last_number"
      RETURNING "id", "category_id" AS "categoryId", "year", "last_number" AS "lastNumber"
    `
    const row = rows[0]
    if (!row) {
      throw new Error(
        `Failed to set sequence offset for category ${categoryId} (${year})`,
      )
    }

    await assertSequenceNotBelowMaxUsed(tx, categoryId, year, lastNumber)

    return {
      categoryId: row.categoryId,
      year: Number(row.year),
      lastNumber: Number(row.lastNumber),
    }
  })
}
