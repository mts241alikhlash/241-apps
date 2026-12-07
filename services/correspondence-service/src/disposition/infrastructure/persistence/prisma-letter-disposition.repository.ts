import { randomUUID } from 'node:crypto'
import { Injectable, NotFoundException } from '@nestjs/common'
import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../core/database/prisma.service.js'
import type { Prisma } from '../../../generated/prisma/client.js'
import type {
  LetterDispositionRecord,
  LetterDispositionWithLetterRecord,
} from '../../domain/entities/letter-disposition.entity.js'
import {
  type CreateDispositionRepoInput,
  type FindMyDispositionsFilter,
  ILetterDispositionRepository,
  type UpdateDispositionRepoInput,
} from '../../domain/repositories/letter-disposition.repository.js'
import {
  buildDispositionUpdateData,
  mapDispositionPrismaError,
  mapDispositionRow,
  mapDispositionWithLetterRow,
} from './disposition.mappers.js'
import {
  buildMyDispositionsWhere,
  INCOMING_LETTER_SUMMARY_SELECT,
} from './disposition.where.js'

@Injectable()
export class PrismaLetterDispositionRepository extends ILetterDispositionRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findById(
    id: string,
  ): Promise<LetterDispositionWithLetterRecord | null> {
    const row = await this.prisma.letterDisposition.findFirst({
      where: {
        id,
        deletedAt: null,
        incomingLetter: { deletedAt: null },
      },
      include: {
        incomingLetter: {
          select: INCOMING_LETTER_SUMMARY_SELECT,
        },
      },
    })
    return row ? mapDispositionWithLetterRow(row) : null
  }

  async findPageByAssignee(
    userId: string,
    query: FindMyDispositionsFilter,
  ): Promise<PaginatedResult<LetterDispositionWithLetterRecord>> {
    const where = buildMyDispositionsWhere(userId, query)
    const skip = (query.page - 1) * query.limit

    const [rows, total] = await Promise.all([
      this.prisma.letterDisposition.findMany({
        where,
        include: {
          incomingLetter: {
            select: INCOMING_LETTER_SUMMARY_SELECT,
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.letterDisposition.count({ where }),
    ])

    return {
      data: rows.map(mapDispositionWithLetterRow),
      total,
      page: query.page,
      limit: query.limit,
    }
  }

  create(input: CreateDispositionRepoInput): Promise<LetterDispositionRecord> {
    return this.runTx(async (tx) => {
      const letter = await tx.incomingLetter.findFirst({
        where: { id: input.incomingLetterId, deletedAt: null },
        select: { id: true },
      })
      if (!letter) {
        throw new NotFoundException('Surat masuk tidak ditemukan')
      }
      const row = await tx.letterDisposition.create({
        data: {
          id: randomUUID(),
          incomingLetterId: input.incomingLetterId,
          assigneeUserId: input.assigneeUserId,
          assigneeNameSnapshot: input.assigneeNameSnapshot,
          assigneePositionSnapshot: input.assigneePositionSnapshot,
          instruction: input.instruction,
          dueDate: input.dueDate,
          status: 'PENDING',
          completionNote: null,
          assignedById: input.assignedById,
          updatedById: input.updatedById,
          completedAt: null,
        },
      })
      return mapDispositionRow(row)
    })
  }

  async update(
    id: string,
    input: UpdateDispositionRepoInput,
  ): Promise<LetterDispositionRecord> {
    try {
      const row = await this.prisma.letterDisposition.update({
        where: {
          id,
          deletedAt: null,
          incomingLetter: { deletedAt: null },
        },
        data: buildDispositionUpdateData(input),
      })
      return mapDispositionRow(row)
    } catch (error: unknown) {
      mapDispositionPrismaError(error)
    }
  }

  async softDelete(id: string, actorId: string): Promise<void> {
    try {
      await this.prisma.letterDisposition.update({
        where: {
          id,
          deletedAt: null,
          incomingLetter: { deletedAt: null },
        },
        data: {
          deletedAt: new Date(),
          updatedById: actorId,
        },
      })
    } catch (error: unknown) {
      mapDispositionPrismaError(error)
    }
  }

  countPendingByYear(year: number): Promise<number> {
    return this.prisma.letterDisposition.count({
      where: {
        deletedAt: null,
        status: { in: ['PENDING', 'IN_PROGRESS'] },
        incomingLetter: {
          deletedAt: null,
          agendaYear: year,
        },
      },
    })
  }

  private async runTx<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(work)
    } catch (error: unknown) {
      mapDispositionPrismaError(error)
    }
  }
}
