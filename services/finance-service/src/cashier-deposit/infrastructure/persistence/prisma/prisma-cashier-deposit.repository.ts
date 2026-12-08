import { ConflictException, Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import {
  centsToDecimalString,
  parseRupiahToCents,
} from '../../../../shared/domain/money.policy.js'
import type {
  CashierDepositItemRecord,
  CashierDepositRecord,
  CashierDepositSourceRef,
  DepositCandidateSourceRecord,
  UnremittedCashReceiptRecord,
} from '../../../domain/entities/cashier-deposit.entity.js'
import {
  type CashierDepositItemRepoInput,
  type CreateCashierDepositRepoInput,
  ICashierDepositRepository,
  type ListCashierDepositsRepoFilter,
  type ListUnremittedReceiptsRepoFilter,
  type ReceiveCashierDepositRepoInput,
  type RejectCashierDepositRepoInput,
  type SubmitCashierDepositRepoInput,
  type UpdateCashierDepositRepoInput,
} from '../../../domain/repositories/cashier-deposit.repository.js'

const CASHIER_DEPOSIT_INCLUDE = {
  items: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: {
      payment: {
        select: {
          id: true,
          receiptNumber: true,
          paymentDate: true,
          payerUserId: true,
          status: true,
          allocations: {
            take: 1,
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            include: {
              bill: {
                select: {
                  payerNameSnapshot: true,
                  payerCodeSnapshot: true,
                },
              },
            },
          },
        },
      },
      savingsTransaction: {
        select: {
          id: true,
          slipNumber: true,
          transactionDate: true,
          status: true,
          note: true,
          savingsAccount: {
            select: {
              userId: true,
            },
          },
        },
      },
      cashTransaction: {
        select: {
          id: true,
          documentNumber: true,
          transactionDate: true,
          status: true,
          description: true,
          counterparty: true,
          category: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.CashierDepositInclude

type CashierDepositRow = Prisma.CashierDepositGetPayload<{
  include: typeof CASHIER_DEPOSIT_INCLUDE
}>

function toItemRecord(
  row: CashierDepositRow['items'][number],
): CashierDepositItemRecord {
  const amountCents = parseRupiahToCents(row.amount.toString())

  if (row.sourceType === 'BILL_PAYMENT' && row.payment) {
    const firstBill = row.payment.allocations[0]?.bill
    return {
      id: row.id,
      depositId: row.depositId,
      sourceType: 'BILL_PAYMENT',
      sourceId: row.paymentId ?? row.payment.id,
      documentNumber: row.payment.receiptNumber,
      transactionDate: row.payment.paymentDate,
      description: 'Pembayaran Tagihan',
      counterpartyUserId: row.payment.payerUserId,
      counterpartyName: firstBill?.payerNameSnapshot ?? '',
      counterpartyCode: firstBill?.payerCodeSnapshot ?? '',
      sourceStatus: row.payment.status,
      amountCents,
      isActive: row.isActive,
      createdAt: row.createdAt,
    }
  }

  if (row.sourceType === 'SAVINGS_DEPOSIT' && row.savingsTransaction) {
    return {
      id: row.id,
      depositId: row.depositId,
      sourceType: 'SAVINGS_DEPOSIT',
      sourceId: row.savingsTransactionId ?? row.savingsTransaction.id,
      documentNumber: row.savingsTransaction.slipNumber,
      transactionDate: row.savingsTransaction.transactionDate,
      description:
        row.savingsTransaction.note?.trim() || 'Setoran Tabungan Santri',
      counterpartyUserId: row.savingsTransaction.savingsAccount.userId,
      counterpartyName: '',
      counterpartyCode: '',
      sourceStatus: row.savingsTransaction.status,
      amountCents,
      isActive: row.isActive,
      createdAt: row.createdAt,
    }
  }

  if (row.cashTransaction) {
    return {
      id: row.id,
      depositId: row.depositId,
      sourceType: 'CASH_INFLOW',
      sourceId: row.cashTransactionId ?? row.cashTransaction.id,
      documentNumber: row.cashTransaction.documentNumber,
      transactionDate: row.cashTransaction.transactionDate,
      description:
        row.cashTransaction.description.trim() ||
        row.cashTransaction.category.name,
      counterpartyUserId: null,
      counterpartyName: row.cashTransaction.counterparty ?? '',
      counterpartyCode: '',
      sourceStatus: row.cashTransaction.status,
      amountCents,
      isActive: row.isActive,
      createdAt: row.createdAt,
    }
  }

  return {
    id: row.id,
    depositId: row.depositId,
    sourceType: row.sourceType,
    sourceId:
      row.paymentId ?? row.savingsTransactionId ?? row.cashTransactionId ?? '',
    documentNumber: '',
    transactionDate: row.createdAt,
    description: '',
    counterpartyUserId: null,
    counterpartyName: '',
    counterpartyCode: '',
    sourceStatus: 'UNKNOWN',
    amountCents,
    isActive: row.isActive,
    createdAt: row.createdAt,
  }
}

function toRecord(row: CashierDepositRow): CashierDepositRecord {
  return {
    id: row.id,
    depositNumber: row.depositNumber,
    depositDate: row.depositDate,
    submittedBy: row.submittedBy,
    submittedAt: row.submittedAt,
    receivedBy: row.receivedBy,
    receivedAt: row.receivedAt,
    totalAmountCents: parseRupiahToCents(row.totalAmount.toString()),
    status: row.status,
    note: row.note,
    rejectionReason: row.rejectionReason,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    items: row.items.map(toItemRecord),
  }
}

function toCreateItemData(
  item: CashierDepositItemRepoInput,
  createdAt: Date,
): Prisma.CashierDepositItemCreateWithoutDepositInput {
  return {
    id: item.id,
    sourceType: item.sourceType,
    payment:
      item.sourceType === 'BILL_PAYMENT'
        ? { connect: { id: item.sourceId } }
        : undefined,
    savingsTransaction:
      item.sourceType === 'SAVINGS_DEPOSIT'
        ? { connect: { id: item.sourceId } }
        : undefined,
    cashTransaction:
      item.sourceType === 'CASH_INFLOW'
        ? { connect: { id: item.sourceId } }
        : undefined,
    amount: centsToDecimalString(item.amountCents),
    isActive: true,
    createdAt,
  }
}

function rethrowDepositConflict(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new ConflictException(
      'Salah satu penerimaan tunai sudah terdaftar pada setoran aktif lain',
    )
  }
  throw error
}

@Injectable()
export class PrismaCashierDepositRepository extends ICashierDepositRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findUnremittedCashReceipts(
    filter: ListUnremittedReceiptsRepoFilter,
  ): Promise<UnremittedCashReceiptRecord[]> {
    const includePayments =
      !filter.sourceType || filter.sourceType === 'BILL_PAYMENT'
    const includeSavings =
      !filter.sourceType || filter.sourceType === 'SAVINGS_DEPOSIT'
    const includeCashInflows =
      !filter.sourceType || filter.sourceType === 'CASH_INFLOW'

    const [payments, savings, cashInflows] = await Promise.all([
      includePayments ? this.queryUnremittedBillPayments(filter) : [],
      includeSavings ? this.queryUnremittedSavingsDeposits(filter) : [],
      includeCashInflows ? this.queryUnremittedCashInflows(filter) : [],
    ])

    return [...payments, ...savings, ...cashInflows].sort((a, b) => {
      const dateDiff = b.transactionDate.getTime() - a.transactionDate.getTime()
      if (dateDiff !== 0) return dateDiff
      const createdDiff = b.createdAt.getTime() - a.createdAt.getTime()
      if (createdDiff !== 0) return createdDiff
      return b.sourceId.localeCompare(a.sourceId)
    })
  }

  async findPaginated(
    filter: ListCashierDepositsRepoFilter,
  ): Promise<PaginatedResponse<CashierDepositRecord>> {
    const where: Prisma.CashierDepositWhereInput = {}
    if (filter.status) where.status = filter.status
    if (filter.submittedBy) where.submittedBy = filter.submittedBy
    if (filter.fromDate || filter.toDate) {
      where.depositDate = {
        ...(filter.fromDate ? { gte: filter.fromDate } : {}),
        ...(filter.toDate ? { lte: filter.toDate } : {}),
      }
    }
    const trimmedSearch = filter.search?.trim()
    if (trimmedSearch) {
      where.OR = [
        { depositNumber: { contains: trimmedSearch, mode: 'insensitive' } },
        { note: { contains: trimmedSearch, mode: 'insensitive' } },
      ]
    }

    const [rows, total] = await Promise.all([
      this.prisma.cashierDeposit.findMany({
        where,
        orderBy: [
          { depositDate: 'desc' },
          { createdAt: 'desc' },
          { id: 'desc' },
        ],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
        include: CASHIER_DEPOSIT_INCLUDE,
      }),
      this.prisma.cashierDeposit.count({ where }),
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
  ): Promise<CashierDepositRecord | null> {
    const row = await this.client(tx).cashierDeposit.findUnique({
      where: { id },
      include: CASHIER_DEPOSIT_INCLUDE,
    })
    return row ? toRecord(row) : null
  }

  async findByIdForUpdate(
    id: string,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord | null> {
    const client = this.txClient(tx)
    const rows = await client.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "cashier_deposits" WHERE "id" = ${id}::uuid FOR UPDATE
    `
    if (rows.length === 0) return null
    return this.findById(id, tx)
  }

  async lockCandidateSources(
    items: readonly CashierDepositSourceRef[],
    tx: LedgerTx,
  ): Promise<DepositCandidateSourceRecord[]> {
    const paymentIds = [
      ...new Set(
        items
          .filter((item) => item.sourceType === 'BILL_PAYMENT')
          .map((item) => item.sourceId),
      ),
    ].sort()
    const savingsIds = [
      ...new Set(
        items
          .filter((item) => item.sourceType === 'SAVINGS_DEPOSIT')
          .map((item) => item.sourceId),
      ),
    ].sort()
    const cashTxIds = [
      ...new Set(
        items
          .filter((item) => item.sourceType === 'CASH_INFLOW')
          .map((item) => item.sourceId),
      ),
    ].sort()

    const client = this.txClient(tx)
    const candidates: DepositCandidateSourceRecord[] = []

    if (paymentIds.length > 0) {
      await client.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "student_payments"
        WHERE "id" = ANY(${paymentIds}::uuid[])
        ORDER BY "id"
        FOR UPDATE
      `
      const rows = await client.studentPayment.findMany({
        where: { id: { in: paymentIds } },
        select: {
          id: true,
          receiptNumber: true,
          status: true,
          paymentMethod: true,
          totalAmount: true,
          cashAccount: { select: { type: true } },
          cashierDepositItems: {
            where: { isActive: true },
            select: { depositId: true },
            take: 1,
          },
        },
      })
      for (const row of rows) {
        candidates.push({
          sourceType: 'BILL_PAYMENT',
          sourceId: row.id,
          documentNumber: row.receiptNumber,
          sourceStatus: row.status,
          cashAccountType: row.cashAccount.type,
          paymentMethod: row.paymentMethod,
          savingsType: null,
          cashDirection: null,
          amountCents: parseRupiahToCents(row.totalAmount.toString()),
          activeDepositId: row.cashierDepositItems[0]?.depositId ?? null,
        })
      }
    }

    if (savingsIds.length > 0) {
      await client.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "student_savings_transactions"
        WHERE "id" = ANY(${savingsIds}::uuid[])
        ORDER BY "id"
        FOR UPDATE
      `
      const rows = await client.studentSavingsTransaction.findMany({
        where: { id: { in: savingsIds } },
        select: {
          id: true,
          slipNumber: true,
          status: true,
          type: true,
          amount: true,
          cashAccount: { select: { type: true } },
          cashierDepositItems: {
            where: { isActive: true },
            select: { depositId: true },
            take: 1,
          },
        },
      })
      for (const row of rows) {
        candidates.push({
          sourceType: 'SAVINGS_DEPOSIT',
          sourceId: row.id,
          documentNumber: row.slipNumber,
          sourceStatus: row.status,
          cashAccountType: row.cashAccount.type,
          paymentMethod: null,
          savingsType: row.type,
          cashDirection: null,
          amountCents: parseRupiahToCents(row.amount.toString()),
          activeDepositId: row.cashierDepositItems[0]?.depositId ?? null,
        })
      }
    }

    if (cashTxIds.length > 0) {
      await client.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "cash_transactions"
        WHERE "id" = ANY(${cashTxIds}::uuid[])
        ORDER BY "id"
        FOR UPDATE
      `
      const rows = await client.cashTransaction.findMany({
        where: { id: { in: cashTxIds } },
        select: {
          id: true,
          documentNumber: true,
          status: true,
          direction: true,
          amount: true,
          cashAccount: { select: { type: true } },
          cashierDepositItems: {
            where: { isActive: true },
            select: { depositId: true },
            take: 1,
          },
        },
      })
      for (const row of rows) {
        candidates.push({
          sourceType: 'CASH_INFLOW',
          sourceId: row.id,
          documentNumber: row.documentNumber,
          sourceStatus: row.status,
          cashAccountType: row.cashAccount.type,
          paymentMethod: null,
          savingsType: null,
          cashDirection: row.direction,
          amountCents: parseRupiahToCents(row.amount.toString()),
          activeDepositId: row.cashierDepositItems[0]?.depositId ?? null,
        })
      }
    }

    return candidates
  }

  async createDraft(
    input: CreateCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord> {
    const baseTime = Date.now()
    try {
      const created = await this.txClient(tx).cashierDeposit.create({
        data: {
          id: input.id,
          depositNumber: input.depositNumber,
          depositDate: input.depositDate,
          submittedBy: input.submittedBy,
          totalAmount: centsToDecimalString(input.totalAmountCents),
          status: 'DRAFT',
          note: input.note,
          items: {
            create: input.items.map((item, index) =>
              toCreateItemData(item, new Date(baseTime + index)),
            ),
          },
        },
        include: CASHIER_DEPOSIT_INCLUDE,
      })
      return toRecord(created)
    } catch (error) {
      rethrowDepositConflict(error)
    }
  }

  async updateDraft(
    input: UpdateCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord> {
    const client = this.txClient(tx)
    const baseTime = Date.now()
    try {
      await client.cashierDepositItem.deleteMany({
        where: { depositId: input.id },
      })
      const updated = await client.cashierDeposit.update({
        where: { id: input.id },
        data: {
          depositDate: input.depositDate,
          totalAmount: centsToDecimalString(input.totalAmountCents),
          status: 'DRAFT',
          note: input.note,
          rejectionReason: null,
          receivedBy: null,
          receivedAt: null,
          submittedAt: null,
          items: {
            create: input.items.map((item, index) =>
              toCreateItemData(item, new Date(baseTime + index)),
            ),
          },
        },
        include: CASHIER_DEPOSIT_INCLUDE,
      })
      return toRecord(updated)
    } catch (error) {
      rethrowDepositConflict(error)
    }
  }

  async markSubmitted(
    input: SubmitCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord> {
    const updated = await this.txClient(tx).cashierDeposit.update({
      where: { id: input.id },
      data: {
        status: 'SUBMITTED',
        submittedBy: input.submittedBy,
        submittedAt: input.submittedAt,
      },
      include: CASHIER_DEPOSIT_INCLUDE,
    })
    return toRecord(updated)
  }

  async markReceived(
    input: ReceiveCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord> {
    const updated = await this.txClient(tx).cashierDeposit.update({
      where: { id: input.id },
      data: {
        status: 'RECEIVED',
        receivedBy: input.receivedBy,
        receivedAt: input.receivedAt,
      },
      include: CASHIER_DEPOSIT_INCLUDE,
    })
    return toRecord(updated)
  }

  async markRejected(
    input: RejectCashierDepositRepoInput,
    tx: LedgerTx,
  ): Promise<CashierDepositRecord> {
    const client = this.txClient(tx)
    await client.cashierDepositItem.updateMany({
      where: { depositId: input.id },
      data: { isActive: false },
    })
    const updated = await client.cashierDeposit.update({
      where: { id: input.id },
      data: {
        status: 'REJECTED',
        receivedBy: input.receivedBy,
        receivedAt: input.receivedAt,
        rejectionReason: input.rejectionReason,
      },
      include: CASHIER_DEPOSIT_INCLUDE,
    })
    return toRecord(updated)
  }

  private async queryUnremittedBillPayments(
    filter: ListUnremittedReceiptsRepoFilter,
  ): Promise<UnremittedCashReceiptRecord[]> {
    const where: Prisma.StudentPaymentWhereInput = {
      status: 'POSTED',
      paymentMethod: 'CASH',
      cashAccount: { type: 'CASH' },
      cashierDepositItems: {
        none: { isActive: true },
      },
    }
    if (filter.receivedBy) where.receivedBy = filter.receivedBy
    if (filter.cashAccountId) where.cashAccountId = filter.cashAccountId
    if (filter.fromDate || filter.toDate) {
      where.paymentDate = {
        ...(filter.fromDate ? { gte: filter.fromDate } : {}),
        ...(filter.toDate ? { lte: filter.toDate } : {}),
      }
    }
    const trimmedSearch = filter.search?.trim()
    if (trimmedSearch) {
      where.OR = [
        { receiptNumber: { contains: trimmedSearch, mode: 'insensitive' } },
        {
          allocations: {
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

    const rows = await this.prisma.studentPayment.findMany({
      where,
      orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      include: {
        cashAccount: { select: { name: true } },
        allocations: {
          take: 1,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          include: {
            bill: {
              select: {
                payerNameSnapshot: true,
                payerCodeSnapshot: true,
              },
            },
          },
        },
      },
    })

    return rows.map((row) => {
      const firstBill = row.allocations[0]?.bill
      return {
        sourceType: 'BILL_PAYMENT',
        sourceId: row.id,
        documentNumber: row.receiptNumber,
        transactionDate: row.paymentDate,
        description: 'Pembayaran Tagihan',
        counterpartyUserId: row.payerUserId,
        counterpartyName: firstBill?.payerNameSnapshot ?? '',
        counterpartyCode: firstBill?.payerCodeSnapshot ?? '',
        cashAccountId: row.cashAccountId,
        cashAccountName: row.cashAccount.name,
        amountCents: parseRupiahToCents(row.totalAmount.toString()),
        actorId: row.receivedBy,
        note: row.note,
        createdAt: row.createdAt,
      }
    })
  }

  private async queryUnremittedSavingsDeposits(
    filter: ListUnremittedReceiptsRepoFilter,
  ): Promise<UnremittedCashReceiptRecord[]> {
    const where: Prisma.StudentSavingsTransactionWhereInput = {
      status: 'POSTED',
      type: 'DEPOSIT',
      cashAccount: { type: 'CASH' },
      cashierDepositItems: {
        none: { isActive: true },
      },
    }
    if (filter.receivedBy) where.processedBy = filter.receivedBy
    if (filter.cashAccountId) where.cashAccountId = filter.cashAccountId
    if (filter.fromDate || filter.toDate) {
      where.transactionDate = {
        ...(filter.fromDate ? { gte: filter.fromDate } : {}),
        ...(filter.toDate ? { lte: filter.toDate } : {}),
      }
    }
    const trimmedSearch = filter.search?.trim()
    if (trimmedSearch) {
      const orClauses: Prisma.StudentSavingsTransactionWhereInput[] = [
        { slipNumber: { contains: trimmedSearch, mode: 'insensitive' } },
        { note: { contains: trimmedSearch, mode: 'insensitive' } },
      ]
      if (
        filter.savingsSearchUserIds &&
        filter.savingsSearchUserIds.length > 0
      ) {
        orClauses.push({
          savingsAccount: {
            userId: { in: [...filter.savingsSearchUserIds] },
          },
        })
      }
      where.OR = orClauses
    }

    const rows = await this.prisma.studentSavingsTransaction.findMany({
      where,
      orderBy: [
        { transactionDate: 'desc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      include: {
        cashAccount: { select: { name: true } },
        savingsAccount: { select: { userId: true } },
      },
    })

    return rows.map((row) => ({
      sourceType: 'SAVINGS_DEPOSIT',
      sourceId: row.id,
      documentNumber: row.slipNumber,
      transactionDate: row.transactionDate,
      description: row.note?.trim() || 'Setoran Tabungan Santri',
      counterpartyUserId: row.savingsAccount.userId,
      counterpartyName: '',
      counterpartyCode: '',
      cashAccountId: row.cashAccountId,
      cashAccountName: row.cashAccount.name,
      amountCents: parseRupiahToCents(row.amount.toString()),
      actorId: row.processedBy,
      note: row.note,
      createdAt: row.createdAt,
    }))
  }

  private async queryUnremittedCashInflows(
    filter: ListUnremittedReceiptsRepoFilter,
  ): Promise<UnremittedCashReceiptRecord[]> {
    const where: Prisma.CashTransactionWhereInput = {
      status: 'APPROVED',
      direction: 'INFLOW',
      cashAccount: { type: 'CASH' },
      cashierDepositItems: {
        none: { isActive: true },
      },
    }
    if (filter.receivedBy) where.createdBy = filter.receivedBy
    if (filter.cashAccountId) where.cashAccountId = filter.cashAccountId
    if (filter.fromDate || filter.toDate) {
      where.transactionDate = {
        ...(filter.fromDate ? { gte: filter.fromDate } : {}),
        ...(filter.toDate ? { lte: filter.toDate } : {}),
      }
    }
    const trimmedSearch = filter.search?.trim()
    if (trimmedSearch) {
      where.OR = [
        { documentNumber: { contains: trimmedSearch, mode: 'insensitive' } },
        { description: { contains: trimmedSearch, mode: 'insensitive' } },
        { counterparty: { contains: trimmedSearch, mode: 'insensitive' } },
      ]
    }

    const rows = await this.prisma.cashTransaction.findMany({
      where,
      orderBy: [
        { transactionDate: 'desc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      include: {
        cashAccount: { select: { name: true } },
        category: { select: { name: true } },
      },
    })

    return rows.map((row) => ({
      sourceType: 'CASH_INFLOW',
      sourceId: row.id,
      documentNumber: row.documentNumber,
      transactionDate: row.transactionDate,
      description: row.description.trim() || row.category.name,
      counterpartyUserId: null,
      counterpartyName: row.counterparty ?? '',
      counterpartyCode: '',
      cashAccountId: row.cashAccountId,
      cashAccountName: row.cashAccount.name,
      amountCents: parseRupiahToCents(row.amount.toString()),
      actorId: row.createdBy,
      note: row.description,
      createdAt: row.createdAt,
    }))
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
