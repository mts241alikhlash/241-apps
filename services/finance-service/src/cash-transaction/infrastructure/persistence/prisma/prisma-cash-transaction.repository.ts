import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import {
  type ActiveCashTransactionDepositRef,
  type ApproveCashTransactionRepoInput,
  type AttachProofFileRepoInput,
  type AttachProofFileResult,
  type CreateCashTransactionRepoInput,
  ICashTransactionRepository,
  type ListCashTransactionsRepoFilter,
  type RejectCashTransactionRepoInput,
  type SubmitCashTransactionRepoInput,
  type UpdateCashTransactionRepoInput,
  type VoidCashTransactionRepoInput,
} from '../../../domain/repositories/cash-transaction.repository.js'
import {
  buildCashTransactionWhere,
  CASH_TRANSACTION_INCLUDE,
  toCashTransactionRecord,
} from './prisma-cash-transaction.where.js'
import {
  approveCashTransactionRecord,
  attachCashTransactionProof,
  insertCashTransaction,
  rejectCashTransactionRecord,
  submitCashTransactionRecord,
  updateCashTransactionFields,
  voidCashTransactionRecord,
} from './prisma-cash-transaction.writer.js'

@Injectable()
export class PrismaCashTransactionRepository extends ICashTransactionRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginated(
    filter: ListCashTransactionsRepoFilter,
  ): Promise<PaginatedResponse<CashTransactionRecord>> {
    const where = buildCashTransactionWhere(filter)
    const orderBy: Prisma.CashTransactionOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { id: filter.sortOrder },
    ]
    const [rows, total] = await Promise.all([
      this.prisma.cashTransaction.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
        include: CASH_TRANSACTION_INCLUDE,
      }),
      this.prisma.cashTransaction.count({ where }),
    ])
    return {
      data: rows.map(toCashTransactionRecord),
      meta: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit),
      },
    }
  }

  async findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<CashTransactionRecord | null> {
    const row = await this.client(tx).cashTransaction.findUnique({
      where: { id },
      include: CASH_TRANSACTION_INCLUDE,
    })
    return row ? toCashTransactionRecord(row) : null
  }

  async findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord | null> {
    const client = this.txClient(tx)
    const lockKey = `cash_transaction:${id}`
    await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`
    const rows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "cash_transactions" WHERE "id" = ${id}::uuid FOR UPDATE
    `
    if (rows.length === 0) return null
    return this.findById(id, tx)
  }

  async create(
    input: CreateCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord> {
    return insertCashTransaction(this.txClient(tx), input)
  }

  async update(
    id: string,
    input: UpdateCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord> {
    return updateCashTransactionFields(this.txClient(tx), id, input)
  }

  async submit(
    input: SubmitCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord> {
    return submitCashTransactionRecord(this.txClient(tx), input)
  }

  async approve(
    input: ApproveCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord> {
    return approveCashTransactionRecord(this.txClient(tx), input)
  }

  async reject(
    input: RejectCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord> {
    return rejectCashTransactionRecord(this.txClient(tx), input)
  }

  async void(
    input: VoidCashTransactionRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransactionRecord> {
    return voidCashTransactionRecord(this.txClient(tx), input)
  }

  async attachProofFile(
    input: AttachProofFileRepoInput,
    tx: LedgerTx,
  ): Promise<AttachProofFileResult> {
    return attachCashTransactionProof(this.txClient(tx), input)
  }

  async findActiveDepositForCashTransaction(
    cashTransactionId: string,
    tx: LedgerTx,
  ): Promise<ActiveCashTransactionDepositRef | null> {
    const item = await this.txClient(tx).cashierDepositItem.findFirst({
      where: { cashTransactionId, isActive: true },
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
