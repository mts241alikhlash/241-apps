import { randomUUID } from 'node:crypto'
import { ConflictException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { CashAccount } from '../../../domain/entities/cash-account.entity.js'
import {
  type CreateCashAccountRepoInput,
  ICashAccountRepository,
  type ListCashAccountsFilter,
  type UpdateCashAccountRepoInput,
} from '../../../domain/repositories/cash-account.repository.js'

@Injectable()
export class PrismaCashAccountRepository extends ICashAccountRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAll(filter?: ListCashAccountsFilter): Promise<CashAccount[]> {
    return this.prisma.cashAccount.findMany({
      where: {
        deletedAt: null,
        ...(filter?.type !== undefined && { type: filter.type }),
        ...(filter?.isActive !== undefined && { isActive: filter.isActive }),
      },
      orderBy: [{ isDefault: 'desc' }, { code: 'asc' }],
    })
  }

  async findById(id: string, tx?: LedgerTx): Promise<CashAccount | null> {
    return this.client(tx).cashAccount.findFirst({
      where: { id, deletedAt: null },
    })
  }

  async findByCode(code: string, tx?: LedgerTx): Promise<CashAccount | null> {
    return this.client(tx).cashAccount.findFirst({
      where: { code, deletedAt: null },
    })
  }

  async findByCoaAccountId(
    coaAccountId: string,
    tx?: LedgerTx,
  ): Promise<CashAccount | null> {
    return this.client(tx).cashAccount.findFirst({
      where: { coaAccountId, deletedAt: null },
    })
  }

  async create(
    input: CreateCashAccountRepoInput,
    tx?: LedgerTx,
  ): Promise<CashAccount> {
    const client = this.client(tx)
    try {
      if (input.isDefault) {
        await client.cashAccount.updateMany({
          where: { isDefault: true, deletedAt: null },
          data: { isDefault: false },
        })
      }
      return await client.cashAccount.create({
        data: {
          id: randomUUID(),
          code: input.code,
          name: input.name,
          type: input.type,
          bankName: input.bankName,
          accountNumber: input.accountNumber,
          accountHolder: input.accountHolder,
          coaAccountId: input.coaAccountId,
          isDefault: input.isDefault,
          isActive: input.isActive,
        },
      })
    } catch (error: unknown) {
      this.rethrowUnique(error)
      throw error
    }
  }

  async update(
    id: string,
    input: UpdateCashAccountRepoInput,
    tx?: LedgerTx,
  ): Promise<CashAccount> {
    const client = this.client(tx)
    try {
      if (input.isDefault === true) {
        await client.cashAccount.updateMany({
          where: { isDefault: true, deletedAt: null, id: { not: id } },
          data: { isDefault: false },
        })
      }
      return await client.cashAccount.update({
        where: { id },
        data: {
          ...(input.code !== undefined && { code: input.code }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.type !== undefined && { type: input.type }),
          ...(input.bankName !== undefined && { bankName: input.bankName }),
          ...(input.accountNumber !== undefined && {
            accountNumber: input.accountNumber,
          }),
          ...(input.accountHolder !== undefined && {
            accountHolder: input.accountHolder,
          }),
          ...(input.isDefault !== undefined && { isDefault: input.isDefault }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
        },
      })
    } catch (error: unknown) {
      this.rethrowUnique(error)
      throw error
    }
  }

  async setStatus(id: string, isActive: boolean): Promise<CashAccount> {
    return this.prisma.cashAccount.update({
      where: { id },
      data: { isActive },
    })
  }

  private client(tx?: LedgerTx): Prisma.TransactionClient | PrismaService {
    return (
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    )
  }

  private rethrowUnique(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Cash account code or COA account is already in use',
      )
    }
  }
}
