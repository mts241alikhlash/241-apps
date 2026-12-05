import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import type {
  PayerReceivablesSummary,
  ReceivablesSummary,
  UnpaidBillsReadFilter,
} from '../../../domain/repositories/bill-read.port.js'
import { BILL_INCLUDE, toStudentBillRecord } from './prisma-bill.mapper.js'
import { buildBillWhere } from './prisma-bill.where.js'

export async function readReceivablesSummary(
  prisma: PrismaService,
  todayWib: Date,
): Promise<ReceivablesSummary> {
  const rows = await prisma.$queryRaw<
    { total_remaining: string; overdue_remaining: string }[]
  >`
    SELECT
      COALESCE(SUM(total_amount - waived_amount - written_off_amount - paid_amount), 0)::text AS total_remaining,
      COALESCE(SUM(CASE
        WHEN due_date IS NOT NULL AND due_date < ${todayWib}::date
        THEN total_amount - waived_amount - written_off_amount - paid_amount
        ELSE 0
      END), 0)::text AS overdue_remaining
    FROM student_bills
    WHERE status IN ('OPEN', 'PARTIAL')
      AND (total_amount - waived_amount - written_off_amount - paid_amount) > 0
  `
  const row = rows[0]
  return {
    totalReceivablesCents: parseRupiahToCents(row?.total_remaining ?? '0'),
    overdueReceivablesCents: parseRupiahToCents(row?.overdue_remaining ?? '0'),
  }
}

export async function readPayerReceivablesSummary(
  prisma: PrismaService,
  payerUserId: string,
  todayWib: Date,
): Promise<PayerReceivablesSummary> {
  const rows = await prisma.$queryRaw<
    {
      running_remaining: string
      overdue_remaining: string
      unpaid_count: number
    }[]
  >`
    SELECT
      COALESCE(SUM(CASE
        WHEN due_date IS NULL OR due_date >= ${todayWib}::date
        THEN total_amount - waived_amount - written_off_amount - paid_amount
        ELSE 0
      END), 0)::text AS running_remaining,
      COALESCE(SUM(CASE
        WHEN due_date IS NOT NULL AND due_date < ${todayWib}::date
        THEN total_amount - waived_amount - written_off_amount - paid_amount
        ELSE 0
      END), 0)::text AS overdue_remaining,
      COUNT(*)::int AS unpaid_count
    FROM student_bills
    WHERE payer_user_id = ${payerUserId}::uuid
      AND status IN ('OPEN', 'PARTIAL')
      AND (total_amount - waived_amount - written_off_amount - paid_amount) > 0
  `
  const row = rows[0]
  const runningInstallmentRemainingCents = parseRupiahToCents(
    row?.running_remaining ?? '0',
  )
  const overdueAmountCents = parseRupiahToCents(row?.overdue_remaining ?? '0')
  return {
    runningInstallmentRemainingCents,
    overdueAmountCents,
    totalRemainingCents: runningInstallmentRemainingCents + overdueAmountCents,
    unpaidBillCount: row?.unpaid_count ?? 0,
  }
}

export async function readUnpaidBills(
  prisma: PrismaService,
  filter: UnpaidBillsReadFilter,
): Promise<StudentBillRecord[]> {
  const baseWhere = buildBillWhere({
    page: 1,
    limit: 1,
    sortBy: 'issueDate',
    sortOrder: 'asc',
    payerKind: filter.payerKind,
    fundId: filter.fundId,
    academicYearId: filter.academicYearId,
    semesterId: filter.semesterId,
    overdueOnly: filter.overdueOnly,
    todayWib: filter.todayWib,
    search: filter.search,
  })

  const rows = await prisma.studentBill.findMany({
    where: {
      ...baseWhere,
      ...(baseWhere.status === undefined && {
        status: { in: ['OPEN', 'PARTIAL'] },
      }),
    },
    orderBy: [{ issueDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
    include: BILL_INCLUDE,
  })
  return rows.map(toStudentBillRecord)
}

export async function readBillsByPayerUserId(
  prisma: PrismaService,
  payerUserId: string,
  filter?: { academicYearId?: string; fundId?: string },
): Promise<StudentBillRecord[]> {
  const rows = await prisma.studentBill.findMany({
    where: {
      payerUserId,
      ...(filter?.academicYearId !== undefined && {
        academicYearId: filter.academicYearId,
      }),
      ...(filter?.fundId !== undefined && {
        items: { some: { fundId: filter.fundId } },
      }),
    },
    orderBy: [{ issueDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
    include: BILL_INCLUDE,
  })
  return rows.map(toStudentBillRecord)
}
