import { randomUUID } from 'node:crypto'
import { Injectable, NotFoundException } from '@nestjs/common'
import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../core/database/prisma.service.js'
import type { Prisma } from '../../../generated/prisma/client.js'
import type { IncomingLetterRecord } from '../../domain/entities/incoming-letter.entity.js'
import {
  type CreateIncomingLetterRepoInput,
  type FindIncomingLettersFilter,
  IIncomingLetterRepository,
  type SetIncomingFileRepoInput,
  type SetIncomingFileResult,
  type UpdateIncomingLetterRepoInput,
} from '../../domain/repositories/incoming-letter.repository.js'
import {
  buildIncomingUpdateData,
  mapIncomingLetterRow,
  mapIncomingPrismaError,
} from './incoming-letter.mappers.js'
import {
  ACTIVE_DISPOSITIONS_INCLUDE,
  buildIncomingLetterOrderBy,
  buildIncomingLetterWhere,
} from './incoming-letter.where.js'

@Injectable()
export class PrismaIncomingLetterRepository extends IIncomingLetterRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPage(
    query: FindIncomingLettersFilter,
  ): Promise<PaginatedResult<IncomingLetterRecord>> {
    const where = buildIncomingLetterWhere(query)
    const orderBy = buildIncomingLetterOrderBy(query.sortBy, query.sortOrder)
    const skip = (query.page - 1) * query.limit

    const [rows, total] = await Promise.all([
      this.prisma.incomingLetter.findMany({
        where,
        include: ACTIVE_DISPOSITIONS_INCLUDE,
        orderBy,
        skip,
        take: query.limit,
      }),
      this.prisma.incomingLetter.count({ where }),
    ])

    return {
      data: rows.map(mapIncomingLetterRow),
      total,
      page: query.page,
      limit: query.limit,
    }
  }

  async findById(id: string): Promise<IncomingLetterRecord | null> {
    const row = await this.prisma.incomingLetter.findFirst({
      where: { id, deletedAt: null },
      include: ACTIVE_DISPOSITIONS_INCLUDE,
    })
    return row ? mapIncomingLetterRow(row) : null
  }

  createWithAgendaNumber(
    input: CreateIncomingLetterRepoInput,
  ): Promise<IncomingLetterRecord> {
    return this.runTx(async (tx) => {
      const agendaNumber = await this.allocateAgendaNumber(tx, input.agendaYear)
      const row = await tx.incomingLetter.create({
        data: {
          id: randomUUID(),
          agendaYear: input.agendaYear,
          agendaNumber,
          originLetterNumber: input.originLetterNumber,
          letterDate: input.letterDate,
          receivedDate: input.receivedDate,
          senderName: input.senderName,
          subject: input.subject,
          urgency: input.urgency,
          summary: input.summary,
          createdById: input.createdById,
          updatedById: input.updatedById,
        },
      })
      return mapIncomingLetterRow(row)
    })
  }

  async update(
    id: string,
    input: UpdateIncomingLetterRepoInput,
  ): Promise<IncomingLetterRecord> {
    try {
      const row = await this.prisma.incomingLetter.update({
        where: { id, deletedAt: null },
        data: buildIncomingUpdateData(input),
        include: ACTIVE_DISPOSITIONS_INCLUDE,
      })
      return mapIncomingLetterRow(row)
    } catch (error: unknown) {
      mapIncomingPrismaError(error)
    }
  }

  setFile(
    id: string,
    input: SetIncomingFileRepoInput,
  ): Promise<SetIncomingFileResult> {
    return this.runTx(async (tx) => {
      const current = await tx.incomingLetter.findFirst({
        where: { id, deletedAt: null },
        select: { fileStorageKey: true },
      })
      if (!current) {
        throw new NotFoundException('Surat masuk tidak ditemukan')
      }
      const row = await tx.incomingLetter.update({
        where: { id, deletedAt: null },
        data: {
          fileStorageKey: input.storageKey,
          fileOriginalName: input.originalName,
          fileMimeType: input.mimeType,
          fileSizeBytes: input.sizeBytes,
          updatedById: input.updatedById,
        },
        include: ACTIVE_DISPOSITIONS_INCLUDE,
      })
      return {
        letter: mapIncomingLetterRow(row),
        previousStorageKey: current.fileStorageKey,
      }
    })
  }

  softDelete(id: string, actorId: string): Promise<void> {
    return this.runTx(async (tx) => {
      const now = new Date()
      await tx.incomingLetter.update({
        where: { id, deletedAt: null },
        data: { deletedAt: now, updatedById: actorId },
      })
      await tx.letterDisposition.updateMany({
        where: { incomingLetterId: id, deletedAt: null },
        data: { deletedAt: now, updatedById: actorId },
      })
    })
  }

  countByYear(year: number): Promise<number> {
    return this.prisma.incomingLetter.count({
      where: { agendaYear: year, deletedAt: null },
    })
  }

  private async allocateAgendaNumber(
    tx: Prisma.TransactionClient,
    year: number,
  ): Promise<number> {
    const rows = await tx.$queryRaw<{ last_number: number }[]>`
      INSERT INTO "incoming_agenda_counters" ("id", "year", "last_number")
      VALUES (gen_random_uuid(), ${year}, 1)
      ON CONFLICT ("year")
      DO UPDATE SET "last_number" = "incoming_agenda_counters"."last_number" + 1
      RETURNING "last_number"
    `
    const next = rows[0]?.last_number
    if (next === undefined) {
      throw new Error(`Failed to allocate incoming agenda number for ${year}`)
    }
    return Number(next)
  }

  private async runTx<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(work)
    } catch (error: unknown) {
      mapIncomingPrismaError(error)
    }
  }
}
