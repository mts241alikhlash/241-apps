import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import {
  centsToDecimalString,
  parseRupiahToCents,
} from '../../../../shared/domain/money.policy.js'
import type {
  TransferConfirmationItemRecord,
  TransferConfirmationRecord,
} from '../../../domain/entities/transfer-confirmation.entity.js'
import {
  type ApproveTransferConfirmationRepoInput,
  type CreateTransferConfirmationRepoInput,
  ITransferConfirmationRepository,
  type ListTransferConfirmationsRepoFilter,
  type RejectTransferConfirmationRepoInput,
} from '../../../domain/repositories/transfer-confirmation.repository.js'

const TRANSFER_CONFIRMATION_INCLUDE = {
  targetCashAccount: {
    select: {
      name: true,
      bankName: true,
      accountNumber: true,
    },
  },
  proofFile: true,
  studentPayment: {
    select: {
      receiptNumber: true,
    },
  },
  items: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: {
      bill: {
        select: {
          billNumber: true,
          payerKind: true,
          payerNameSnapshot: true,
          payerCodeSnapshot: true,
        },
      },
      billItem: {
        select: {
          description: true,
        },
      },
    },
  },
} satisfies Prisma.TransferConfirmationInclude

type TransferConfirmationRow = Prisma.TransferConfirmationGetPayload<{
  include: typeof TRANSFER_CONFIRMATION_INCLUDE
}>

function toItemRecord(
  row: TransferConfirmationRow['items'][number],
): TransferConfirmationItemRecord {
  return {
    id: row.id,
    confirmationId: row.confirmationId,
    billId: row.billId,
    billNumber: row.bill.billNumber,
    billItemId: row.billItemId,
    billItemDescription: row.billItem.description,
    amountCents: parseRupiahToCents(row.amount.toString()),
    createdAt: row.createdAt,
  }
}

function toRecord(row: TransferConfirmationRow): TransferConfirmationRecord {
  const firstBill = row.items[0]?.bill
  return {
    id: row.id,
    confirmationNumber: row.confirmationNumber,
    payerUserId: row.payerUserId,
    payerKind: firstBill?.payerKind ?? null,
    payerName: firstBill?.payerNameSnapshot ?? '',
    payerCode: firstBill?.payerCodeSnapshot ?? '',
    targetCashAccountId: row.targetCashAccountId,
    targetCashAccountName: row.targetCashAccount.name,
    targetBankName: row.targetCashAccount.bankName,
    targetAccountNumber: row.targetCashAccount.accountNumber,
    transferDate: row.transferDate,
    amountCents: parseRupiahToCents(row.amount.toString()),
    proofFileId: row.proofFileId,
    proofFile: {
      id: row.proofFile.id,
      originalName: row.proofFile.originalName,
      mimeType: row.proofFile.mimeType,
      sizeBytes: row.proofFile.sizeBytes,
      storageKey: row.proofFile.storageKey,
      uploadedBy: row.proofFile.uploadedBy,
      createdAt: row.proofFile.createdAt,
    },
    note: row.note,
    status: row.status,
    rejectionReason: row.rejectionReason,
    reviewedBy: row.reviewedBy,
    reviewedAt: row.reviewedAt,
    studentPaymentId: row.studentPaymentId,
    studentPaymentReceiptNumber: row.studentPayment?.receiptNumber ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    items: row.items.map(toItemRecord),
  }
}

@Injectable()
export class PrismaTransferConfirmationRepository extends ITransferConfirmationRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findPaginated(
    filter: ListTransferConfirmationsRepoFilter,
  ): Promise<PaginatedResponse<TransferConfirmationRecord>> {
    const where: Prisma.TransferConfirmationWhereInput = {}
    if (filter.payerUserId) where.payerUserId = filter.payerUserId
    if (filter.status) where.status = filter.status
    if (filter.targetCashAccountId) {
      where.targetCashAccountId = filter.targetCashAccountId
    }
    if (filter.fromDate || filter.toDate) {
      where.transferDate = {
        ...(filter.fromDate ? { gte: filter.fromDate } : {}),
        ...(filter.toDate ? { lte: filter.toDate } : {}),
      }
    }
    const trimmedSearch = filter.search?.trim()
    if (trimmedSearch) {
      where.OR = [
        {
          confirmationNumber: {
            contains: trimmedSearch,
            mode: 'insensitive',
          },
        },
        {
          items: {
            some: {
              bill: {
                OR: [
                  {
                    payerNameSnapshot: {
                      contains: trimmedSearch,
                      mode: 'insensitive',
                    },
                  },
                  {
                    payerCodeSnapshot: {
                      contains: trimmedSearch,
                      mode: 'insensitive',
                    },
                  },
                ],
              },
            },
          },
        },
      ]
    }

    const [rows, total] = await Promise.all([
      this.prisma.transferConfirmation.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
        include: TRANSFER_CONFIRMATION_INCLUDE,
      }),
      this.prisma.transferConfirmation.count({ where }),
    ])

    return {
      data: rows.map(toRecord),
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
  ): Promise<TransferConfirmationRecord | null> {
    const row = await this.client(tx).transferConfirmation.findUnique({
      where: { id },
      include: TRANSFER_CONFIRMATION_INCLUDE,
    })
    return row ? toRecord(row) : null
  }

  async findByIdForPayer(
    id: string,
    payerUserId: string,
  ): Promise<TransferConfirmationRecord | null> {
    const row = await this.prisma.transferConfirmation.findFirst({
      where: { id, payerUserId },
      include: TRANSFER_CONFIRMATION_INCLUDE,
    })
    return row ? toRecord(row) : null
  }

  async findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord | null> {
    const client = this.txClient(tx)
    const rows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "transfer_confirmations" WHERE "id" = ${id}::uuid FOR UPDATE
    `
    if (rows.length === 0) return null
    return this.findById(id, tx)
  }

  async createWithProofAndItems(
    input: CreateTransferConfirmationRepoInput,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord> {
    const client = this.txClient(tx)
    await client.financeProofFile.create({
      data: {
        id: input.proofFile.id,
        originalName: input.proofFile.originalName,
        mimeType: input.proofFile.mimeType,
        sizeBytes: input.proofFile.sizeBytes,
        storageKey: input.proofFile.storageKey,
        uploadedBy: input.proofFile.uploadedBy,
      },
    })

    const baseTime = Date.now()
    const created = await client.transferConfirmation.create({
      data: {
        id: input.id,
        confirmationNumber: input.confirmationNumber,
        payerUserId: input.payerUserId,
        targetCashAccountId: input.targetCashAccountId,
        transferDate: input.transferDate,
        amount: centsToDecimalString(input.amountCents),
        proofFileId: input.proofFile.id,
        note: input.note,
        status: 'PENDING',
        items: {
          create: input.items.map((item, index) => ({
            id: item.id,
            billId: item.billId,
            billItemId: item.billItemId,
            amount: centsToDecimalString(item.amountCents),
            createdAt: new Date(baseTime + index),
          })),
        },
      },
      include: TRANSFER_CONFIRMATION_INCLUDE,
    })
    return toRecord(created)
  }

  async markApproved(
    input: ApproveTransferConfirmationRepoInput,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord> {
    const updated = await this.txClient(tx).transferConfirmation.update({
      where: { id: input.id },
      data: {
        status: 'APPROVED',
        studentPaymentId: input.studentPaymentId,
        reviewedBy: input.reviewedBy,
        reviewedAt: input.reviewedAt,
        rejectionReason: null,
      },
      include: TRANSFER_CONFIRMATION_INCLUDE,
    })
    return toRecord(updated)
  }

  async markRejected(
    input: RejectTransferConfirmationRepoInput,
    tx: LedgerTx,
  ): Promise<TransferConfirmationRecord> {
    const updated = await this.txClient(tx).transferConfirmation.update({
      where: { id: input.id },
      data: {
        status: 'REJECTED',
        rejectionReason: input.rejectionReason,
        reviewedBy: input.reviewedBy,
        reviewedAt: input.reviewedAt,
      },
      include: TRANSFER_CONFIRMATION_INCLUDE,
    })
    return toRecord(updated)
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
