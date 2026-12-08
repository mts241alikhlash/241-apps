import { MONTH_NAMES } from '../../shared/config'
import type { StudentBillItem } from '../../shared/types'

const ACADEMIC_MONTH_ORDER = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6] as const

export interface MonthlyMatrixCell {
  month: number
  monthLabel: string
  billed: number
  paid: number
  remaining: number
  status: 'NONE' | 'PAID' | 'PARTIAL' | 'OPEN'
}

export interface StudentMonthlyMatrixResult {
  hasMonthlyBills: boolean
  months: MonthlyMatrixCell[]
  nonMonthlySummary: {
    count: number
    billed: number
    paid: number
    remaining: number
  }
}

export interface GradeBillingProgressRow {
  groupName: string
  payerCount: number
  billCount: number
  billed: number
  paid: number
  remaining: number
  progressPercent: number
}

export interface FeeTypeBillingProgressRow {
  feeTypeId: string
  label: string
  itemCount: number
  billed: number
  paid: number
  remaining: number
  progressPercent: number
}

export interface BillingProgressTotals {
  payerCount: number
  billCount: number
  billed: number
  paid: number
  remaining: number
  progressPercent: number
}

function roundPercent(paid: number, billed: number): number {
  if (billed <= 0) return 0
  return Math.round((paid / billed) * 1000) / 10
}

export function buildStudentMonthlyMatrix(
  bills: readonly Pick<
    StudentBillItem,
    | 'periodYear'
    | 'periodMonth'
    | 'totalAmount'
    | 'waivedAmount'
    | 'writtenOffAmount'
    | 'paidAmount'
    | 'remainingAmount'
    | 'status'
  >[],
): StudentMonthlyMatrixResult {
  const byMonth = new Map<
    number,
    { billed: number; paid: number; remaining: number }
  >()
  const nonMonthlySummary = { count: 0, billed: 0, paid: 0, remaining: 0 }
  let hasMonthlyBills = false

  for (const bill of bills) {
    if (bill.status === 'VOIDED') continue
    const netBilled = Math.max(
      0,
      bill.totalAmount - bill.waivedAmount - bill.writtenOffAmount,
    )
    if (bill.periodMonth && bill.periodMonth >= 1 && bill.periodMonth <= 12) {
      hasMonthlyBills = true
      const existing = byMonth.get(bill.periodMonth) ?? {
        billed: 0,
        paid: 0,
        remaining: 0,
      }
      existing.billed += netBilled
      existing.paid += bill.paidAmount
      existing.remaining += bill.remainingAmount
      byMonth.set(bill.periodMonth, existing)
    } else {
      nonMonthlySummary.count += 1
      nonMonthlySummary.billed += netBilled
      nonMonthlySummary.paid += bill.paidAmount
      nonMonthlySummary.remaining += bill.remainingAmount
    }
  }

  const months: MonthlyMatrixCell[] = ACADEMIC_MONTH_ORDER.map((month) => {
    const entry = byMonth.get(month)
    const monthLabel = MONTH_NAMES[month - 1] ?? String(month)
    if (!entry) {
      return {
        month,
        monthLabel,
        billed: 0,
        paid: 0,
        remaining: 0,
        status: 'NONE',
      }
    }
    const status: MonthlyMatrixCell['status'] =
      entry.remaining <= 0 && entry.billed > 0
        ? 'PAID'
        : entry.paid > 0
          ? 'PARTIAL'
          : 'OPEN'
    return {
      month,
      monthLabel,
      billed: entry.billed,
      paid: entry.paid,
      remaining: entry.remaining,
      status,
    }
  })

  return { hasMonthlyBills, months, nonMonthlySummary }
}

export function buildGradeBillingProgress(
  bills: readonly StudentBillItem[],
  studentGradeByUserId: ReadonlyMap<string, string>,
): { rows: GradeBillingProgressRow[]; totals: BillingProgressTotals } {
  const groups = new Map<
    string,
    {
      payers: Set<string>
      billCount: number
      billed: number
      paid: number
      remaining: number
    }
  >()
  const allPayers = new Set<string>()
  let totalBillCount = 0
  let totalBilled = 0
  let totalPaid = 0
  let totalRemaining = 0

  for (const bill of bills) {
    if (bill.status === 'VOIDED') continue
    const groupName =
      studentGradeByUserId.get(bill.payerUserId) ??
      (bill.payerKind === 'APPLICANT' ? 'Pendaftar PSB' : 'Tanpa Tingkat')
    const netBilled = Math.max(
      0,
      bill.totalAmount - bill.waivedAmount - bill.writtenOffAmount,
    )
    const entry = groups.get(groupName) ?? {
      payers: new Set<string>(),
      billCount: 0,
      billed: 0,
      paid: 0,
      remaining: 0,
    }
    entry.payers.add(bill.payerUserId)
    entry.billCount += 1
    entry.billed += netBilled
    entry.paid += bill.paidAmount
    entry.remaining += bill.remainingAmount
    groups.set(groupName, entry)

    allPayers.add(bill.payerUserId)
    totalBillCount += 1
    totalBilled += netBilled
    totalPaid += bill.paidAmount
    totalRemaining += bill.remainingAmount
  }

  const rows: GradeBillingProgressRow[] = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'id'))
    .map(([groupName, entry]) => ({
      groupName,
      payerCount: entry.payers.size,
      billCount: entry.billCount,
      billed: entry.billed,
      paid: entry.paid,
      remaining: entry.remaining,
      progressPercent: roundPercent(entry.paid, entry.billed),
    }))

  return {
    rows,
    totals: {
      payerCount: allPayers.size,
      billCount: totalBillCount,
      billed: totalBilled,
      paid: totalPaid,
      remaining: totalRemaining,
      progressPercent: roundPercent(totalPaid, totalBilled),
    },
  }
}

export function buildFeeTypeBillingProgress(
  bills: readonly StudentBillItem[],
  feeTypesById: ReadonlyMap<string, { code: string; name: string }>,
): {
  rows: FeeTypeBillingProgressRow[]
  totals: {
    itemCount: number
    billed: number
    paid: number
    remaining: number
    progressPercent: number
  }
} {
  const groups = new Map<
    string,
    {
      label: string
      itemCount: number
      billed: number
      paid: number
      remaining: number
    }
  >()
  let totalItemCount = 0
  let totalBilled = 0
  let totalPaid = 0
  let totalRemaining = 0

  for (const bill of bills) {
    if (bill.status === 'VOIDED') continue
    for (const item of bill.items) {
      if (item.isVoided) continue
      const key = item.feeTypeId ?? 'OTHER'
      const ref = item.feeTypeId ? feeTypesById.get(item.feeTypeId) : undefined
      const label = ref ? `${ref.code} - ${ref.name}` : item.description
      const netBilled = Math.max(
        0,
        item.amount - item.waivedAmount - item.writtenOffAmount,
      )
      const entry = groups.get(key) ?? {
        label,
        itemCount: 0,
        billed: 0,
        paid: 0,
        remaining: 0,
      }
      entry.itemCount += 1
      entry.billed += netBilled
      entry.paid += item.paidAmount
      entry.remaining += item.remainingAmount
      groups.set(key, entry)

      totalItemCount += 1
      totalBilled += netBilled
      totalPaid += item.paidAmount
      totalRemaining += item.remainingAmount
    }
  }

  const rows: FeeTypeBillingProgressRow[] = [...groups.entries()]
    .sort(([, a], [, b]) => b.billed - a.billed)
    .map(([feeTypeId, entry]) => ({
      feeTypeId,
      label: entry.label,
      itemCount: entry.itemCount,
      billed: entry.billed,
      paid: entry.paid,
      remaining: entry.remaining,
      progressPercent: roundPercent(entry.paid, entry.billed),
    }))

  return {
    rows,
    totals: {
      itemCount: totalItemCount,
      billed: totalBilled,
      paid: totalPaid,
      remaining: totalRemaining,
      progressPercent: roundPercent(totalPaid, totalBilled),
    },
  }
}
