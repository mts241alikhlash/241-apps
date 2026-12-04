import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import {
  IJournalRepository,
  type ListJournalsRepoFilter,
} from '../../../domain/repositories/journal.repository.js'

const DAY_MS = 86_400_000

type JournalRow = Prisma.JournalEntryGetPayload<{
  include: { lines: true }
}>

function toJournalEntryRecord(row: JournalRow): JournalEntryRecord {
  return {
    id: row.id,
    entryNumber: row.entryNumber,
    entryDate: row.entryDate,
    description: row.description,
    sourceType: row.sourceType,
    sourceId: row.sourceId,
    sourceRef: row.sourceRef,
    status: row.status,
    reversesEntryId: row.reversesEntryId,
    reversedByEntryId: row.reversedByEntryId,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    lines: row.lines.map((line) => ({
      id: line.id,
      lineOrder: line.lineOrder,
      accountId: line.accountId,
      fundId: line.fundId,
      categoryId: line.categoryId,
      debitCents: parseRupiahToCents(line.debit.toString()),
      creditCents: parseRupiahToCents(line.credit.toString()),
      memo: line.memo,
    })),
  }
}

@Injectable()
export class PrismaJournalRepository extends IJournalRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginated(
    filter: ListJournalsRepoFilter,
  ): Promise<PaginatedResponse<JournalEntryRecord>> {
    const where: Prisma.JournalEntryWhereInput = {
      ...(filter.sourceType !== undefined && { sourceType: filter.sourceType }),
      ...(filter.status !== undefined && { status: filter.status }),
      ...((filter.fromDate !== undefined || filter.toDate !== undefined) && {
        entryDate: {
          ...(filter.fromDate !== undefined && { gte: filter.fromDate }),
          ...(filter.toDate !== undefined && {
            lt: new Date(filter.toDate.getTime() + DAY_MS),
          }),
        },
      }),
      ...((filter.fundId !== undefined || filter.accountId !== undefined) && {
        lines: {
          some: {
            ...(filter.fundId !== undefined && { fundId: filter.fundId }),
            ...(filter.accountId !== undefined && {
              accountId: filter.accountId,
            }),
          },
        },
      }),
    }

    const orderBy: Prisma.JournalEntryOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { id: filter.sortOrder },
    ]

    const [rows, total] = await Promise.all([
      this.prisma.journalEntry.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
        include: { lines: { orderBy: { lineOrder: 'asc' } } },
      }),
      this.prisma.journalEntry.count({ where }),
    ])

    return {
      data: rows.map(toJournalEntryRecord),
      meta: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit),
      },
    }
  }

  async findById(id: string): Promise<JournalEntryRecord | null> {
    const row = await this.prisma.journalEntry.findUnique({
      where: { id },
      include: { lines: { orderBy: { lineOrder: 'asc' } } },
    })
    return row ? toJournalEntryRecord(row) : null
  }
}
