import { randomUUID } from 'node:crypto'
import { ConflictException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { Fund, FundUsage } from '../../../domain/entities/fund.entity.js'
import {
  type CreateFundRepoInput,
  IFundRepository,
  type ListFundsFilter,
  type UpdateFundRepoInput,
} from '../../../domain/repositories/fund.repository.js'

@Injectable()
export class PrismaFundRepository extends IFundRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAll(filter?: ListFundsFilter): Promise<Fund[]> {
    return this.prisma.fund.findMany({
      where: {
        deletedAt: null,
        ...(filter?.isActive !== undefined && { isActive: filter.isActive }),
        ...(filter?.kind !== undefined && { kind: filter.kind }),
        ...(filter?.restriction !== undefined && {
          restriction: filter.restriction,
        }),
      },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    })
  }

  async findById(id: string, tx?: LedgerTx): Promise<Fund | null> {
    return this.client(tx).fund.findFirst({
      where: { id, deletedAt: null },
    })
  }

  async findByIds(ids: readonly string[], tx?: LedgerTx): Promise<Fund[]> {
    const unique = [...new Set(ids)]
    if (unique.length === 0) return []
    return this.client(tx).fund.findMany({
      where: { id: { in: unique }, deletedAt: null },
    })
  }

  async findByCode(code: string, tx?: LedgerTx): Promise<Fund | null> {
    return this.client(tx).fund.findFirst({
      where: { code, deletedAt: null },
    })
  }

  async create(input: CreateFundRepoInput): Promise<Fund> {
    try {
      return await this.prisma.fund.create({
        data: {
          id: randomUUID(),
          code: input.code,
          name: input.name,
          restriction: input.restriction,
          kind: input.kind,
          description: input.description,
          isSystem: false,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
        },
      })
    } catch (error: unknown) {
      this.rethrowUnique(error, input.code)
      throw error
    }
  }

  async update(id: string, input: UpdateFundRepoInput): Promise<Fund> {
    try {
      return await this.prisma.fund.update({
        where: { id },
        data: {
          ...(input.code !== undefined && { code: input.code }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.restriction !== undefined && {
            restriction: input.restriction,
          }),
          ...(input.kind !== undefined && { kind: input.kind }),
          ...(input.description !== undefined && {
            description: input.description,
          }),
          ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
        },
      })
    } catch (error: unknown) {
      if (input.code) this.rethrowUnique(error, input.code)
      throw error
    }
  }

  async setStatus(id: string, isActive: boolean): Promise<Fund> {
    return this.prisma.fund.update({
      where: { id },
      data: { isActive },
    })
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.fund.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    })
  }

  async getUsage(id: string): Promise<FundUsage> {
    const row = await this.prisma.fund.findFirst({
      where: { id, deletedAt: null },
      select: {
        _count: {
          select: {
            categories: { where: { deletedAt: null } },
            journalLines: true,
            cashTransactions: true,
            cashTransfers: true,
            outgoingFundTransfers: true,
            incomingFundTransfers: true,
          },
        },
      },
    })
    return {
      hasCategories: (row?._count.categories ?? 0) > 0,
      hasJournalLines: (row?._count.journalLines ?? 0) > 0,
      hasCashTransactions: (row?._count.cashTransactions ?? 0) > 0,
      hasCashTransfers: (row?._count.cashTransfers ?? 0) > 0,
      hasFundTransfers:
        (row?._count.outgoingFundTransfers ?? 0) > 0 ||
        (row?._count.incomingFundTransfers ?? 0) > 0,
    }
  }

  private client(tx?: LedgerTx): Prisma.TransactionClient | PrismaService {
    return (
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    )
  }

  private rethrowUnique(error: unknown, code: string): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(`Fund code ${code} already exists`)
    }
  }
}
