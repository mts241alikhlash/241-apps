import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../../../domain/entities/savings.entity.js'
import {
  type ActiveSavingsDepositRef,
  type CreateSavingsTransactionRepoInput,
  ISavingsRepository,
  type ListSavingsAccountsRepoFilter,
  type ListSavingsTransactionsRepoFilter,
  type SavingsAccountsPageResult,
  type VoidSavingsTransactionRepoInput,
} from '../../../domain/repositories/savings.repository.js'
import {
  toStudentSavingsAccountRecord,
  toStudentSavingsTransactionRecord,
} from './prisma-savings.mapper.js'
import {
  buildSavingsAccountWhere,
  buildSavingsTransactionWhere,
} from './prisma-savings.where.js'
import {
  insertSavingsTransactionAndRecalculate,
  voidSavingsTransactionAndRecalculate,
} from './prisma-savings.writer.js'

@Injectable()
export class PrismaSavingsRepository extends ISavingsRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginatedAccounts(
    filter: ListSavingsAccountsRepoFilter,
  ): Promise<SavingsAccountsPageResult> {
    const where = buildSavingsAccountWhere(filter)
    const orderBy: Prisma.StudentSavingsAccountOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { id: filter.sortOrder },
    ]
    const [rows, total, sumAggregate] = await Promise.all([
      this.prisma.studentSavingsAccount.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.studentSavingsAccount.count({ where }),
      this.prisma.studentSavingsAccount.aggregate({
        _sum: { currentBalance: true },
      }),
    ])
    const totalSumStr = sumAggregate._sum.currentBalance?.toString() ?? '0'
    return {
      data: rows.map(toStudentSavingsAccountRecord),
      meta: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit),
        totalSavingsLiabilityCents: parseRupiahToCents(totalSumStr),
      },
    }
  }

  async sumTotalLiability(): Promise<bigint> {
    const agg = await this.prisma.studentSavingsAccount.aggregate({
      _sum: { currentBalance: true },
    })
    return parseRupiahToCents(agg._sum.currentBalance?.toString() ?? '0')
  }

  async findAccountByUserId(
    userId: string,
    tx?: LedgerTx,
  ): Promise<StudentSavingsAccountRecord | null> {
    const row = await this.client(tx).studentSavingsAccount.findUnique({
      where: { userId },
    })
    return row ? toStudentSavingsAccountRecord(row) : null
  }

  async findOrCreateAccountForUpdate(
    userId: string,
    tx: LedgerTx,
  ): Promise<StudentSavingsAccountRecord> {
    const client = this.txClient(tx)
    await client.$executeRaw`
      INSERT INTO "student_savings_accounts" ("id", "user_id", "current_balance", "is_active", "created_at", "updated_at")
      VALUES (${randomUUID()}::uuid, ${userId}::uuid, 0, true, NOW(), NOW())
      ON CONFLICT ("user_id") DO NOTHING
    `
    await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "student_savings_accounts" WHERE "user_id" = ${userId}::uuid FOR UPDATE
    `
    const account = await this.findAccountByUserId(userId, tx)
    if (!account) {
      throw new Error(`Failed to lock savings account for user ${userId}`)
    }
    return account
  }

  async findAccountByUserIdForUpdate(
    userId: string,
    tx: LedgerTx,
  ): Promise<StudentSavingsAccountRecord | null> {
    const client = this.txClient(tx)
    const rows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "student_savings_accounts" WHERE "user_id" = ${userId}::uuid FOR UPDATE
    `
    if (rows.length === 0) return null
    return this.findAccountByUserId(userId, tx)
  }

  async findAccountByTransactionIdForUpdate(
    transactionId: string,
    tx: LedgerTx,
  ): Promise<StudentSavingsAccountRecord | null> {
    const client = this.txClient(tx)
    const txRows = await client.$queryRaw<{ savings_account_id: string }[]>`
      SELECT "savings_account_id" FROM "student_savings_transactions" WHERE "id" = ${transactionId}::uuid
    `
    const savingsAccountId = txRows[0]?.savings_account_id
    if (!savingsAccountId) return null

    const lockedRows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "student_savings_accounts" WHERE "id" = ${savingsAccountId}::uuid FOR UPDATE
    `
    if (lockedRows.length === 0) return null

    const lockedTxRows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "student_savings_transactions" WHERE "id" = ${transactionId}::uuid FOR UPDATE
    `
    if (lockedTxRows.length === 0) return null

    const row = await client.studentSavingsAccount.findUnique({
      where: { id: savingsAccountId },
    })
    return row ? toStudentSavingsAccountRecord(row) : null
  }

  async findTransactionById(
    id: string,
    tx?: LedgerTx,
  ): Promise<StudentSavingsTransactionRecord | null> {
    const row = await this.client(tx).studentSavingsTransaction.findUnique({
      where: { id },
    })
    return row ? toStudentSavingsTransactionRecord(row) : null
  }

  async findPaginatedTransactions(
    filter: ListSavingsTransactionsRepoFilter,
  ): Promise<PaginatedResponse<StudentSavingsTransactionRecord>> {
    const where = buildSavingsTransactionWhere(filter)
    const orderBy: Prisma.StudentSavingsTransactionOrderByWithRelationInput[] =
      [
        { [filter.sortBy]: filter.sortOrder },
        { createdAt: filter.sortOrder },
        { id: filter.sortOrder },
      ]
    const [rows, total] = await Promise.all([
      this.prisma.studentSavingsTransaction.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.studentSavingsTransaction.count({ where }),
    ])
    return {
      data: rows.map(toStudentSavingsTransactionRecord),
      meta: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit),
      },
    }
  }

  async recordTransactionAndRecalculate(
    input: CreateSavingsTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<StudentSavingsTransactionRecord> {
    return insertSavingsTransactionAndRecalculate(this.txClient(tx), input)
  }

  async markVoidedAndRecalculate(
    input: VoidSavingsTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<StudentSavingsTransactionRecord> {
    return voidSavingsTransactionAndRecalculate(this.txClient(tx), input)
  }

  async findActiveDepositForSavingsTransaction(
    savingsTransactionId: string,
    tx: LedgerTx,
  ): Promise<ActiveSavingsDepositRef | null> {
    const item = await this.txClient(tx).cashierDepositItem.findFirst({
      where: { savingsTransactionId, isActive: true },
      select: {
        deposit: {
          select: {
            depositNumber: true,
            status: true,
          },
        },
      },
    })
    return item ? item.deposit : null
  }

  private client(tx?: LedgerTx): Prisma.TransactionClient | PrismaService {
    return (
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    )
  }

  private txClient(tx: LedgerTx): Prisma.TransactionClient {
    return tx as unknown as Prisma.TransactionClient
  }
}
