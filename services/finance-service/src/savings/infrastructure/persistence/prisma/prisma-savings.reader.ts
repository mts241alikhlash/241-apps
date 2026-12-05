import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { StudentSavingsTransactionRecord } from '../../../domain/entities/savings.entity.js'
import type { SavingsAccountTotalsRecord } from '../../../domain/repositories/savings-read.port.js'
import {
  toStudentSavingsAccountRecord,
  toStudentSavingsTransactionRecord,
} from './prisma-savings.mapper.js'
import {
  buildSavingsAccountWhere,
  buildSavingsTransactionWhere,
} from './prisma-savings.where.js'

const DAY_MS = 86_400_000

export async function readAllSavingsAccountsWithTotals(
  prisma: PrismaService,
  filter?: { userIds?: readonly string[]; isActive?: boolean; asOfDate?: Date },
): Promise<SavingsAccountTotalsRecord[]> {
  const where = buildSavingsAccountWhere({
    page: 1,
    limit: 1,
    sortBy: 'createdAt',
    sortOrder: 'asc',
    userIds: filter?.userIds,
    isActive: filter?.isActive,
  })

  const accounts = await prisma.studentSavingsAccount.findMany({
    where,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  if (accounts.length === 0) return []

  const grouped = await prisma.studentSavingsTransaction.groupBy({
    by: ['savingsAccountId', 'type'],
    where: {
      savingsAccountId: { in: accounts.map((a) => a.id) },
      status: 'POSTED',
      ...(filter?.asOfDate !== undefined && {
        transactionDate: { lt: new Date(filter.asOfDate.getTime() + DAY_MS) },
      }),
    },
    _sum: { amount: true },
  })

  const totalsMap = new Map<
    string,
    { depositsCents: bigint; withdrawalsCents: bigint }
  >()
  for (const row of grouped) {
    const entry = totalsMap.get(row.savingsAccountId) ?? {
      depositsCents: 0n,
      withdrawalsCents: 0n,
    }
    const amt = parseRupiahToCents(row._sum.amount?.toString() ?? '0')
    if (row.type === 'WITHDRAWAL') {
      entry.withdrawalsCents += amt
    } else {
      entry.depositsCents += amt
    }
    totalsMap.set(row.savingsAccountId, entry)
  }

  return accounts.flatMap((account) => {
    const record = toStudentSavingsAccountRecord(account)
    const totals = totalsMap.get(record.id) ?? {
      depositsCents: 0n,
      withdrawalsCents: 0n,
    }
    if (
      filter?.asOfDate !== undefined &&
      totals.depositsCents === 0n &&
      totals.withdrawalsCents === 0n
    ) {
      return []
    }
    const currentBalanceCents =
      filter?.asOfDate !== undefined
        ? totals.depositsCents - totals.withdrawalsCents
        : record.currentBalanceCents
    return [
      {
        ...record,
        currentBalanceCents,
        totalDepositsCents: totals.depositsCents,
        totalWithdrawalsCents: totals.withdrawalsCents,
      },
    ]
  })
}

export async function readAllSavingsTransactionsByAccountId(
  prisma: PrismaService,
  savingsAccountId: string,
  filter?: { fromDate?: Date; toDate?: Date },
): Promise<StudentSavingsTransactionRecord[]> {
  const where = buildSavingsTransactionWhere({
    savingsAccountId,
    page: 1,
    limit: 1,
    sortBy: 'transactionDate',
    sortOrder: 'asc',
    fromDate: filter?.fromDate,
    toDate: filter?.toDate,
  })

  const rows = await prisma.studentSavingsTransaction.findMany({
    where,
    orderBy: [{ transactionDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
  })
  return rows.map(toStudentSavingsTransactionRecord)
}
