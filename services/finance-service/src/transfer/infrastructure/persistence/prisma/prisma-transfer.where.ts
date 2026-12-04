import type { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'
import type { ListCashTransfersRepoFilter } from '../../../domain/repositories/cash-transfer.repository.js'
import type { ListFundTransfersRepoFilter } from '../../../domain/repositories/fund-transfer.repository.js'

const DAY_MS = 86_400_000

export function toCashTransferRecord(
  row: Prisma.CashTransferGetPayload<Record<string, never>>,
): CashTransferRecord {
  return {
    id: row.id,
    documentNumber: row.documentNumber,
    transferDate: row.transferDate,
    fromCashAccountId: row.fromCashAccountId,
    toCashAccountId: row.toCashAccountId,
    fundId: row.fundId,
    amountCents: parseRupiahToCents(row.amount.toString()),
    description: row.description,
    status: row.status,
    createdBy: row.createdBy,
    voidReason: row.voidReason,
    journalEntryId: row.journalEntryId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function toFundTransferRecord(
  row: Prisma.FundTransferGetPayload<Record<string, never>>,
): FundTransferRecord {
  return {
    id: row.id,
    documentNumber: row.documentNumber,
    transferDate: row.transferDate,
    cashAccountId: row.cashAccountId,
    fromFundId: row.fromFundId,
    toFundId: row.toFundId,
    amountCents: parseRupiahToCents(row.amount.toString()),
    description: row.description,
    status: row.status,
    createdBy: row.createdBy,
    voidReason: row.voidReason,
    journalEntryId: row.journalEntryId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function buildCashTransferWhere(
  filter: ListCashTransfersRepoFilter,
): Prisma.CashTransferWhereInput {
  return {
    ...(filter.status !== undefined && { status: filter.status }),
    ...(filter.fundId !== undefined && { fundId: filter.fundId }),
    ...(filter.cashAccountId !== undefined && {
      OR: [
        { fromCashAccountId: filter.cashAccountId },
        { toCashAccountId: filter.cashAccountId },
      ],
    }),
    ...((filter.fromDate !== undefined || filter.toDate !== undefined) && {
      transferDate: {
        ...(filter.fromDate !== undefined && { gte: filter.fromDate }),
        ...(filter.toDate !== undefined && {
          lt: new Date(filter.toDate.getTime() + DAY_MS),
        }),
      },
    }),
  }
}

export function buildFundTransferWhere(
  filter: ListFundTransfersRepoFilter,
): Prisma.FundTransferWhereInput {
  return {
    ...(filter.status !== undefined && { status: filter.status }),
    ...(filter.cashAccountId !== undefined && {
      cashAccountId: filter.cashAccountId,
    }),
    ...(filter.fundId !== undefined && {
      OR: [{ fromFundId: filter.fundId }, { toFundId: filter.fundId }],
    }),
    ...((filter.fromDate !== undefined || filter.toDate !== undefined) && {
      transferDate: {
        ...(filter.fromDate !== undefined && { gte: filter.fromDate }),
        ...(filter.toDate !== undefined && {
          lt: new Date(filter.toDate.getTime() + DAY_MS),
        }),
      },
    }),
  }
}
