import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import { centsToDecimalString } from '../../../../shared/domain/money.policy.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import {
  type CreateCashTransferRepoInput,
  ICashTransferRepository,
  type ListCashTransfersRepoFilter,
  type VoidCashTransferRepoInput,
} from '../../../domain/repositories/cash-transfer.repository.js'
import {
  buildCashTransferWhere,
  toCashTransferRecord,
} from './prisma-transfer.where.js'

@Injectable()
export class PrismaCashTransferRepository extends ICashTransferRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginated(
    filter: ListCashTransfersRepoFilter,
  ): Promise<PaginatedResponse<CashTransferRecord>> {
    const where = buildCashTransferWhere(filter)
    const orderBy: Prisma.CashTransferOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { id: filter.sortOrder },
    ]
    const [rows, total] = await Promise.all([
      this.prisma.cashTransfer.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.cashTransfer.count({ where }),
    ])
    return {
      data: rows.map(toCashTransferRecord),
      meta: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit),
      },
    }
  }

  async findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<CashTransferRecord | null> {
    const client = tx as unknown as Prisma.TransactionClient
    const lockKey = `cash_transfer:${id}`
    await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`
    const row = await client.cashTransfer.findUnique({ where: { id } })
    return row ? toCashTransferRecord(row) : null
  }

  async create(
    input: CreateCashTransferRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransferRecord> {
    const client = tx as unknown as Prisma.TransactionClient
    const row = await client.cashTransfer.create({
      data: {
        id: input.id,
        documentNumber: input.documentNumber,
        transferDate: input.transferDate,
        fromCashAccountId: input.fromCashAccountId,
        toCashAccountId: input.toCashAccountId,
        fundId: input.fundId,
        amount: centsToDecimalString(input.amountCents),
        description: input.description,
        status: 'POSTED',
        createdBy: input.createdBy,
        journalEntryId: input.journalEntryId,
      },
    })
    return toCashTransferRecord(row)
  }

  async markVoided(
    input: VoidCashTransferRepoInput,
    tx: LedgerTx,
  ): Promise<CashTransferRecord> {
    const client = tx as unknown as Prisma.TransactionClient
    const row = await client.cashTransfer.update({
      where: { id: input.id },
      data: { status: 'VOIDED', voidReason: input.voidReason },
    })
    return toCashTransferRecord(row)
  }
}
