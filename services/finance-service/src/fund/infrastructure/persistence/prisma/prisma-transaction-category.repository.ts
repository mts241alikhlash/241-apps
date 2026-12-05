import { randomUUID } from 'node:crypto'
import { ConflictException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { TransactionCategory } from '../../../domain/entities/transaction-category.entity.js'
import {
  type CreateCategoryRepoInput,
  ITransactionCategoryRepository,
  type ListCategoriesFilter,
  type UpdateCategoryRepoInput,
} from '../../../domain/repositories/transaction-category.repository.js'

@Injectable()
export class PrismaTransactionCategoryRepository extends ITransactionCategoryRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAllByFund(
    fundId: string,
    filter?: ListCategoriesFilter,
    tx?: LedgerTx,
  ): Promise<TransactionCategory[]> {
    const client =
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    return client.transactionCategory.findMany({
      where: {
        fundId,
        deletedAt: null,
        ...(filter?.direction !== undefined && { direction: filter.direction }),
        ...(filter?.scope !== undefined && { scope: filter.scope }),
        ...(filter?.isActive !== undefined && { isActive: filter.isActive }),
      },
      orderBy: [{ direction: 'asc' }, { code: 'asc' }],
    })
  }

  async findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<TransactionCategory | null> {
    const client =
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    return client.transactionCategory.findFirst({
      where: { id, deletedAt: null },
    })
  }

  async findByIdInFund(
    id: string,
    fundId: string,
  ): Promise<TransactionCategory | null> {
    return this.prisma.transactionCategory.findFirst({
      where: { id, fundId, deletedAt: null },
    })
  }

  async findByCodeInFund(
    fundId: string,
    code: string,
  ): Promise<TransactionCategory | null> {
    return this.prisma.transactionCategory.findFirst({
      where: { fundId, code, deletedAt: null },
    })
  }

  async create(input: CreateCategoryRepoInput): Promise<TransactionCategory> {
    try {
      return await this.prisma.transactionCategory.create({
        data: {
          id: randomUUID(),
          fundId: input.fundId,
          code: input.code,
          name: input.name,
          direction: input.direction,
          scope: input.scope,
          coaAccountId: input.coaAccountId,
          isActive: input.isActive,
        },
      })
    } catch (error: unknown) {
      this.rethrowUnique(error, input.code)
      throw error
    }
  }

  async update(
    id: string,
    input: UpdateCategoryRepoInput,
  ): Promise<TransactionCategory> {
    try {
      return await this.prisma.transactionCategory.update({
        where: { id },
        data: {
          ...(input.code !== undefined && { code: input.code }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.direction !== undefined && { direction: input.direction }),
          ...(input.scope !== undefined && { scope: input.scope }),
          ...(input.coaAccountId !== undefined && {
            coaAccountId: input.coaAccountId,
          }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
        },
      })
    } catch (error: unknown) {
      if (input.code) this.rethrowUnique(error, input.code)
      throw error
    }
  }

  async setStatus(id: string, isActive: boolean): Promise<TransactionCategory> {
    return this.prisma.transactionCategory.update({
      where: { id },
      data: { isActive },
    })
  }

  private rethrowUnique(error: unknown, code: string): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(`Category code ${code} already exists`)
    }
  }
}
