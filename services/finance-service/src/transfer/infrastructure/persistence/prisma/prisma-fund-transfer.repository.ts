import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import { centsToDecimalString } from '../../../../shared/domain/money.policy.js'
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'
import {
  type CreateFundTransferRepoInput,
  IFundTransferRepository,
  type ListFundTransfersRepoFilter,
  type VoidFundTransferRepoInput,
} from '../../../domain/repositories/fund-transfer.repository.js'
import {
  buildFundTransferWhere,
  toFundTransferRecord,
} from './prisma-transfer.where.js'

@Injectable()
export class PrismaFundTransferRepository extends IFundTransferRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginated(
    filter: ListFundTransfersRepoFilter,
  ): Promise<PaginatedResponse<FundTransferRecord>> {
    const where = buildFundTransferWhere(filter)
    const orderBy: Prisma.FundTransferOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { id: filter.sortOrder },
    ]
    const [rows, total] = await Promise.all([
      this.prisma.fundTransfer.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.fundTransfer.count({ where }),
    ])
    return {
      data: rows.map(toFundTransferRecord),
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
  ): Promise<FundTransferRecord | null> {
    const client = tx as unknown as Prisma.TransactionClient
    const lockKey = `fund_transfer:${id}`
    await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`
    const row = await client.fundTransfer.findUnique({ where: { id } })
    return row ? toFundTransferRecord(row) : null
  }

  async create(
    input: CreateFundTransferRepoInput,
    tx: LedgerTx,
  ): Promise<FundTransferRecord> {
    const client = tx as unknown as Prisma.TransactionClient
    const row = await client.fundTransfer.create({
      data: {
        id: input.id,
        documentNumber: input.documentNumber,
        transferDate: input.transferDate,
        cashAccountId: input.cashAccountId,
        fromFundId: input.fromFundId,
        toFundId: input.toFundId,
        amount: centsToDecimalString(input.amountCents),
        description: input.description,
        status: 'POSTED',
        createdBy: input.createdBy,
        journalEntryId: input.journalEntryId,
      },
    })
    return toFundTransferRecord(row)
  }

  async markVoided(
    input: VoidFundTransferRepoInput,
    tx: LedgerTx,
  ): Promise<FundTransferRecord> {
    const client = tx as unknown as Prisma.TransactionClient
    const row = await client.fundTransfer.update({
      where: { id: input.id },
      data: { status: 'VOIDED', voidReason: input.voidReason },
    })
    return toFundTransferRecord(row)
  }
}
