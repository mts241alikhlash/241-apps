import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import {
  type ActivePaymentDepositRef,
  type AttachPaymentProofRepoInput,
  type AttachPaymentProofResult,
  type CreatePaymentRepoInput,
  IPaymentRepository,
  type ListPaymentsRepoFilter,
  type VoidPaymentRepoInput,
} from '../../../domain/repositories/payment.repository.js'
import {
  PAYMENT_INCLUDE,
  toStudentPaymentRecord,
} from './prisma-payment.mapper.js'
import { buildPaymentWhere } from './prisma-payment.where.js'
import {
  attachPaymentProof,
  insertPayment,
  voidPaymentRecord,
} from './prisma-payment.writer.js'

@Injectable()
export class PrismaPaymentRepository extends IPaymentRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginated(
    filter: ListPaymentsRepoFilter,
  ): Promise<PaginatedResponse<StudentPaymentRecord>> {
    const where = buildPaymentWhere(filter)
    const orderBy: Prisma.StudentPaymentOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { id: filter.sortOrder },
    ]
    const [rows, total] = await Promise.all([
      this.prisma.studentPayment.findMany({
        where,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
        include: PAYMENT_INCLUDE,
      }),
      this.prisma.studentPayment.count({ where }),
    ])
    return {
      data: rows.map(toStudentPaymentRecord),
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
  ): Promise<StudentPaymentRecord | null> {
    const row = await this.client(tx).studentPayment.findUnique({
      where: { id },
      include: PAYMENT_INCLUDE,
    })
    return row ? toStudentPaymentRecord(row) : null
  }

  async findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<StudentPaymentRecord | null> {
    const client = this.txClient(tx)
    const rows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "student_payments" WHERE "id" = ${id}::uuid FOR UPDATE
    `
    if (rows.length === 0) return null
    return this.findById(id, tx)
  }

  async create(
    input: CreatePaymentRepoInput,
    tx: LedgerTx,
  ): Promise<StudentPaymentRecord> {
    return insertPayment(this.txClient(tx), input)
  }

  async markVoided(
    input: VoidPaymentRepoInput,
    tx: LedgerTx,
  ): Promise<StudentPaymentRecord> {
    return voidPaymentRecord(this.txClient(tx), input)
  }

  async attachProofFile(
    input: AttachPaymentProofRepoInput,
    tx: LedgerTx,
  ): Promise<AttachPaymentProofResult> {
    return attachPaymentProof(this.txClient(tx), input)
  }

  async findActiveDepositForPayment(
    paymentId: string,
    tx: LedgerTx,
  ): Promise<ActivePaymentDepositRef | null> {
    const item = await this.txClient(tx).cashierDepositItem.findFirst({
      where: { paymentId, isActive: true },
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
