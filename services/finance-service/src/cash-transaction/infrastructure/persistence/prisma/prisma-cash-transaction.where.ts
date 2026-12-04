import type { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ListCashTransactionsRepoFilter } from '../../../domain/repositories/cash-transaction.repository.js'

const DAY_MS = 86_400_000

export const CASH_TRANSACTION_INCLUDE = { proofFile: true } as const

export type CashTransactionRow = Prisma.CashTransactionGetPayload<{
  include: typeof CASH_TRANSACTION_INCLUDE
}>

export function toCashTransactionRecord(
  row: CashTransactionRow,
): CashTransactionRecord {
  return {
    id: row.id,
    documentNumber: row.documentNumber,
    direction: row.direction,
    transactionDate: row.transactionDate,
    cashAccountId: row.cashAccountId,
    fundId: row.fundId,
    categoryId: row.categoryId,
    amountCents: parseRupiahToCents(row.amount.toString()),
    description: row.description,
    counterparty: row.counterparty,
    proofFileId: row.proofFileId,
    proofFile: row.proofFile
      ? {
          id: row.proofFile.id,
          originalName: row.proofFile.originalName,
          mimeType: row.proofFile.mimeType,
          sizeBytes: row.proofFile.sizeBytes,
          storageKey: row.proofFile.storageKey,
          uploadedBy: row.proofFile.uploadedBy,
          createdAt: row.proofFile.createdAt,
        }
      : null,
    status: row.status,
    budgetWarningConfirmed: row.budgetWarningConfirmed,
    createdBy: row.createdBy,
    submittedAt: row.submittedAt,
    approvedBy: row.approvedBy,
    approvedAt: row.approvedAt,
    rejectionReason: row.rejectionReason,
    voidReason: row.voidReason,
    journalEntryId: row.journalEntryId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function buildCashTransactionWhere(
  filter: ListCashTransactionsRepoFilter,
): Prisma.CashTransactionWhereInput {
  const search = filter.search?.trim()
  return {
    ...(filter.direction !== undefined && { direction: filter.direction }),
    ...(filter.status !== undefined && { status: filter.status }),
    ...(filter.cashAccountId !== undefined && {
      cashAccountId: filter.cashAccountId,
    }),
    ...(filter.fundId !== undefined && { fundId: filter.fundId }),
    ...(filter.categoryId !== undefined && { categoryId: filter.categoryId }),
    ...((filter.fromDate !== undefined || filter.toDate !== undefined) && {
      transactionDate: {
        ...(filter.fromDate !== undefined && { gte: filter.fromDate }),
        ...(filter.toDate !== undefined && {
          lt: new Date(filter.toDate.getTime() + DAY_MS),
        }),
      },
    }),
    ...(search && {
      OR: [
        { documentNumber: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { counterparty: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
}
