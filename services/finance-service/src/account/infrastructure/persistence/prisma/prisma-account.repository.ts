import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type {
  Account,
  AccountUsage,
} from '../../../domain/entities/account.entity.js'
import {
  type CreateAccountRepoInput,
  IAccountRepository,
  type ListAccountsFilter,
  type UpdateAccountRepoInput,
} from '../../../domain/repositories/account.repository.js'
import {
  allocateCashPostingCoa,
  rethrowAccountUnique,
} from './prisma-account.writer.js'

@Injectable()
export class PrismaAccountRepository extends IAccountRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAll(filter?: ListAccountsFilter): Promise<Account[]> {
    const search = filter?.search?.trim()
    return this.prisma.account.findMany({
      where: {
        deletedAt: null,
        ...(filter?.type !== undefined && { type: filter.type }),
        ...(filter?.isPosting !== undefined && { isPosting: filter.isPosting }),
        ...(filter?.isActive !== undefined && { isActive: filter.isActive }),
        ...(search && {
          OR: [
            { code: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: [{ code: 'asc' }],
    })
  }

  async findById(id: string, tx?: LedgerTx): Promise<Account | null> {
    return this.client(tx).account.findFirst({
      where: { id, deletedAt: null },
    })
  }

  async findByIds(ids: readonly string[], tx?: LedgerTx): Promise<Account[]> {
    const unique = [...new Set(ids)]
    if (unique.length === 0) return []
    return this.client(tx).account.findMany({
      where: { id: { in: unique }, deletedAt: null },
    })
  }

  async findByCode(code: string, tx?: LedgerTx): Promise<Account | null> {
    return this.client(tx).account.findFirst({
      where: { code, deletedAt: null },
    })
  }

  async create(input: CreateAccountRepoInput, tx?: LedgerTx): Promise<Account> {
    try {
      return await this.client(tx).account.create({
        data: {
          id: randomUUID(),
          code: input.code,
          name: input.name,
          type: input.type,
          normalBalance: input.normalBalance,
          restriction: input.restriction,
          parentId: input.parentId,
          isPosting: input.isPosting,
          isSystem: false,
          isActive: input.isActive,
        },
      })
    } catch (error: unknown) {
      rethrowAccountUnique(error, input.code)
      throw error
    }
  }

  async update(
    id: string,
    input: UpdateAccountRepoInput,
    tx?: LedgerTx,
  ): Promise<Account> {
    try {
      return await this.client(tx).account.update({
        where: { id },
        data: {
          ...(input.code !== undefined && { code: input.code }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.type !== undefined && { type: input.type }),
          ...(input.normalBalance !== undefined && {
            normalBalance: input.normalBalance,
          }),
          ...(input.restriction !== undefined && {
            restriction: input.restriction,
          }),
          ...(input.parentId !== undefined && { parentId: input.parentId }),
          ...(input.isPosting !== undefined && { isPosting: input.isPosting }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
        },
      })
    } catch (error: unknown) {
      if (input.code) rethrowAccountUnique(error, input.code)
      throw error
    }
  }

  async setStatus(id: string, isActive: boolean): Promise<Account> {
    return this.prisma.account.update({
      where: { id },
      data: { isActive },
    })
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.account.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    })
  }

  async allocateCashPostingAccount(
    name: string,
    tx?: LedgerTx,
  ): Promise<Account> {
    if (tx) {
      return allocateCashPostingCoa(
        tx as unknown as Prisma.TransactionClient,
        name,
      )
    }
    return this.prisma.$transaction((client) =>
      allocateCashPostingCoa(client, name),
    )
  }

  async wouldCreateCycle(
    accountId: string,
    candidateParentId: string,
  ): Promise<boolean> {
    const visited = new Set<string>()
    let cursor: string | null = candidateParentId
    while (cursor) {
      if (cursor === accountId) return true
      if (visited.has(cursor)) return false
      visited.add(cursor)
      const parent: { parentId: string | null } | null =
        await this.prisma.account.findFirst({
          where: { id: cursor, deletedAt: null },
          select: { parentId: true },
        })
      cursor = parent?.parentId ?? null
    }
    return false
  }

  async getUsage(id: string): Promise<AccountUsage> {
    const row = await this.prisma.account.findFirst({
      where: { id, deletedAt: null },
      select: {
        cashAccount: { where: { deletedAt: null }, select: { id: true } },
        _count: {
          select: {
            children: { where: { deletedAt: null } },
            categories: { where: { deletedAt: null } },
            journalLines: true,
          },
        },
      },
    })
    return {
      hasChildren: (row?._count.children ?? 0) > 0,
      hasCashAccount:
        row?.cashAccount !== null && row?.cashAccount !== undefined,
      hasCategories: (row?._count.categories ?? 0) > 0,
      hasJournalLines: (row?._count.journalLines ?? 0) > 0,
    }
  }

  private client(tx?: LedgerTx): Prisma.TransactionClient | PrismaService {
    return (
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    )
  }
}
