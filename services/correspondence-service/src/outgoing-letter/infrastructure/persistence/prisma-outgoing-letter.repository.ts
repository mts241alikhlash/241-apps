import { Injectable } from '@nestjs/common'
import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import { ILetterCategoryRepository } from '../../../category/domain/repositories/letter-category.repository.js'
import { PrismaService } from '../../../core/database/prisma.service.js'
import type { Prisma } from '../../../generated/prisma/client.js'
import type { OutgoingLetterRecord } from '../../domain/entities/outgoing-letter.entity.js'
import {
  type CreateAndIssueOutgoingLetterRepoInput,
  type CreateOutgoingLetterRepoInput,
  type FindOutgoingLettersFilter,
  IOutgoingLetterRepository,
  type IssueOutgoingLetterRepoInput,
  type MarkVoidOutgoingLetterRepoInput,
  type OutgoingLetterYearStatusCounts,
  type ReserveOutgoingLetterRepoInput,
  type SetOutgoingArchiveFileRepoInput,
  type UpdateOutgoingLetterRepoInput,
} from '../../domain/repositories/outgoing-letter.repository.js'
import {
  buildCreateData,
  mapOutgoingLetterRow,
  mapPrismaWriteError,
} from './outgoing-letter.mappers.js'
import {
  buildOutgoingLetterOrderBy,
  buildOutgoingLetterWhere,
} from './outgoing-letter.where.js'
import {
  createAndIssueInTx,
  issueInTx,
  markVoidInTx,
  reserveInTx,
  setArchiveFileInTx,
  softDeleteInTx,
  updateInTx,
} from './outgoing-letter.writer.js'

@Injectable()
export class PrismaOutgoingLetterRepository extends IOutgoingLetterRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: ILetterCategoryRepository,
  ) {
    super()
  }

  async findPage(
    query: FindOutgoingLettersFilter,
  ): Promise<PaginatedResult<OutgoingLetterRecord>> {
    const where = buildOutgoingLetterWhere(query)
    const orderBy = buildOutgoingLetterOrderBy(query.sortBy, query.sortOrder)
    const skip = (query.page - 1) * query.limit

    const [rows, total] = await Promise.all([
      this.prisma.outgoingLetter.findMany({
        where,
        orderBy,
        skip,
        take: query.limit,
      }),
      this.prisma.outgoingLetter.count({ where }),
    ])

    return {
      data: rows.map(mapOutgoingLetterRow),
      total,
      page: query.page,
      limit: query.limit,
    }
  }

  async findById(id: string): Promise<OutgoingLetterRecord | null> {
    const row = await this.prisma.outgoingLetter.findFirst({
      where: { id, deletedAt: null },
    })
    return row ? mapOutgoingLetterRow(row) : null
  }

  async countStatusByYear(
    year: number,
  ): Promise<OutgoingLetterYearStatusCounts> {
    const groups = await this.prisma.outgoingLetter.groupBy({
      by: ['status'],
      where: {
        deletedAt: null,
        letterYear: year,
        status: { in: ['ISSUED', 'DRAFT', 'RESERVED'] },
      },
      _count: { _all: true },
    })
    const counts: OutgoingLetterYearStatusCounts = {
      issued: 0,
      draft: 0,
      reserved: 0,
    }
    for (const group of groups) {
      if (group.status === 'ISSUED') counts.issued = group._count._all
      else if (group.status === 'DRAFT') counts.draft = group._count._all
      else if (group.status === 'RESERVED') counts.reserved = group._count._all
    }
    return counts
  }

  async create(
    input: CreateOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord> {
    try {
      const row = await this.prisma.outgoingLetter.create({
        data: buildCreateData(input),
      })
      return mapOutgoingLetterRow(row)
    } catch (error: unknown) {
      mapPrismaWriteError(error)
    }
  }

  createAndIssueInTransaction(
    input: CreateAndIssueOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord> {
    return this.runTx((tx) => createAndIssueInTx(tx, this.categories, input))
  }

  reserveInTransaction(
    input: ReserveOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord> {
    return this.runTx((tx) => reserveInTx(tx, this.categories, input))
  }

  update(
    id: string,
    input: UpdateOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord> {
    return this.runTx((tx) => updateInTx(tx, id, input))
  }

  issueInTransaction(
    id: string,
    input: IssueOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord> {
    return this.runTx((tx) => issueInTx(tx, this.categories, id, input))
  }

  markVoid(
    id: string,
    input: MarkVoidOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord> {
    return this.runTx((tx) => markVoidInTx(tx, id, input))
  }

  softDelete(id: string, actorId: string): Promise<void> {
    return this.runTx((tx) => softDeleteInTx(tx, id, actorId))
  }

  setArchiveFile(
    id: string,
    input: SetOutgoingArchiveFileRepoInput,
  ): Promise<OutgoingLetterRecord> {
    return this.runTx((tx) => setArchiveFileInTx(tx, id, input))
  }

  private async runTx<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(work)
    } catch (error: unknown) {
      mapPrismaWriteError(error)
    }
  }
}
