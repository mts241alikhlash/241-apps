import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import { monthlyBillLockKey } from '../../../domain/policies/bill.policy.js'
import {
  type BillPaidAmountUpdateInput,
  type CreateBillAdjustmentRepoInput,
  type CreateBillRepoInput,
  IBillRepository,
  type ListBillsRepoFilter,
  type VoidBillRepoInput,
} from '../../../domain/repositories/bill.repository.js'
import { BILL_INCLUDE, toStudentBillRecord } from './prisma-bill.mapper.js'
import { buildBillWhere } from './prisma-bill.where.js'
import {
  applyBillPaidAmounts,
  insertAdjustmentAndUpdateBill,
  insertBill,
  voidBillRecord,
} from './prisma-bill.writer.js'

@Injectable()
export class PrismaBillRepository extends IBillRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginated(
    filter: ListBillsRepoFilter,
  ): Promise<PaginatedResponse<StudentBillRecord>> {
    const where = buildBillWhere(filter)
    const orderBy: Prisma.StudentBillOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { id: filter.sortOrder },
    ]
    const [rows, total] = await Promise.all([
      this.prisma.studentBill.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
        include: BILL_INCLUDE,
      }),
      this.prisma.studentBill.count({ where }),
    ])
    return {
      data: rows.map(toStudentBillRecord),
      meta: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit),
      },
    }
  }

  async findById(id: string, tx?: LedgerTx): Promise<StudentBillRecord | null> {
    const row = await this.client(tx).studentBill.findUnique({
      where: { id },
      include: BILL_INCLUDE,
    })
    return row ? toStudentBillRecord(row) : null
  }

  async findByIds(
    ids: readonly string[],
    tx?: LedgerTx,
  ): Promise<StudentBillRecord[]> {
    const uniqueIds = [...new Set(ids)]
    if (uniqueIds.length === 0) return []
    const rows = await this.client(tx).studentBill.findMany({
      where: { id: { in: uniqueIds } },
      include: BILL_INCLUDE,
    })
    return rows.map(toStudentBillRecord)
  }

  async findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<StudentBillRecord | null> {
    const client = this.txClient(tx)
    const rows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "student_bills" WHERE "id" = ${id}::uuid FOR UPDATE
    `
    if (rows.length === 0) return null
    return this.findById(id, tx)
  }

  async findByIdsForUpdate(
    ids: readonly string[],
    tx: LedgerTx,
  ): Promise<StudentBillRecord[]> {
    const sortedIds = [...new Set(ids)].sort()
    if (sortedIds.length === 0) return []
    const client = this.txClient(tx)
    for (const id of sortedIds) {
      await client.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "student_bills" WHERE "id" = ${id}::uuid FOR UPDATE
      `
    }
    return this.findByIds(sortedIds, tx)
  }

  async acquireMonthlyLock(
    input: {
      payerUserId: string
      feeTypeId: string
      periodYear: number
      periodMonth: number
    },
    tx: LedgerTx,
  ): Promise<void> {
    const key = monthlyBillLockKey(
      input.payerUserId,
      input.feeTypeId,
      input.periodYear,
      input.periodMonth,
    )
    await this.txClient(tx)
      .$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`
  }

  async findMonthlyBilledPayerUserIds(
    input: {
      feeTypeId: string
      periodYear: number
      periodMonth: number
      payerUserIds?: readonly string[]
    },
    tx?: LedgerTx,
  ): Promise<Set<string>> {
    if (input.payerUserIds?.length === 0) {
      return new Set()
    }
    const rows = await this.client(tx).studentBillItem.findMany({
      where: {
        feeTypeId: input.feeTypeId,
        periodYear: input.periodYear,
        periodMonth: input.periodMonth,
        isVoided: false,
        ...(input.payerUserIds !== undefined && {
          payerUserId: { in: [...input.payerUserIds] },
        }),
      },
      select: { payerUserId: true },
    })
    return new Set(rows.map((row) => row.payerUserId))
  }

  async createBill(
    input: CreateBillRepoInput,
    tx: LedgerTx,
  ): Promise<StudentBillRecord> {
    return insertBill(this.txClient(tx), input)
  }

  async applyAdjustment(
    input: CreateBillAdjustmentRepoInput,
    tx: LedgerTx,
  ): Promise<StudentBillRecord> {
    return insertAdjustmentAndUpdateBill(this.txClient(tx), input)
  }

  async applyPaidAmounts(
    updates: readonly BillPaidAmountUpdateInput[],
    tx: LedgerTx,
  ): Promise<StudentBillRecord[]> {
    return applyBillPaidAmounts(this.txClient(tx), updates)
  }

  async markVoided(
    input: VoidBillRepoInput,
    tx: LedgerTx,
  ): Promise<StudentBillRecord> {
    return voidBillRecord(this.txClient(tx), input)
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
