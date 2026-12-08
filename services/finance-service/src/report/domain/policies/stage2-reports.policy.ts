import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import {
  computeBillItemRemainingCents,
  computeBillRemainingCents,
} from '../../../bill/domain/policies/bill.policy.js'
import type { StudentPaymentRecord } from '../../../payment/domain/entities/payment.entity.js'
import type {
  StudentLookupRef,
  StudentStatusFilter,
} from '../../../platform/student-lookup/student-lookup.port.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../../../savings/domain/entities/savings.entity.js'
import type { SavingsAccountTotalsRecord } from '../../../savings/domain/repositories/savings-read.port.js'
import { sumCents } from '../../../shared/domain/money.policy.js'
import type {
  ArrearsPayerItem,
  ArrearsReport,
  PayerDirectoryEntry,
  SavingsCardReport,
  SavingsRecapItem,
  SavingsRecapReport,
  StudentBillsReport,
  StudentLedgerBillItem,
} from '../entities/stage2-report.entity.js'

function fallbackPayerEntry(bill: StudentBillRecord): PayerDirectoryEntry {
  return {
    userId: bill.payerUserId,
    payerKind: bill.payerKind,
    name: bill.payerNameSnapshot,
    nis: bill.payerKind === 'STUDENT' ? bill.payerCodeSnapshot : null,
    registrationNumber:
      bill.payerKind === 'APPLICANT' ? bill.payerCodeSnapshot : null,
    payerCode: bill.payerCodeSnapshot,
    gradeName: null,
    waveName: null,
    studentId: bill.studentId,
    admissionApplicationId: bill.admissionApplicationId,
    studentStatus: null,
  }
}

function effectiveBillRemainingCents(
  bill: StudentBillRecord,
  fundId?: string,
): bigint {
  if (bill.status === 'VOIDED') {
    return 0n
  }
  if (fundId !== undefined) {
    return sumCents(
      bill.items
        .filter((item) => !item.isVoided && item.fundId === fundId)
        .map((item) => computeBillItemRemainingCents(item)),
    )
  }
  return computeBillRemainingCents(bill)
}

export function buildArrearsReport(input: {
  asOfDate: Date
  bills: readonly StudentBillRecord[]
  directory: ReadonlyMap<string, PayerDirectoryEntry>
  fundId?: string
  overdueOnly?: boolean
  studentStatus?: StudentStatusFilter
}): ArrearsReport {
  const byPayer = new Map<string, ArrearsPayerItem>()
  const asOfTime = input.asOfDate.getTime()

  for (const bill of input.bills) {
    const remainingCents = effectiveBillRemainingCents(bill, input.fundId)
    if (remainingCents <= 0n) continue

    const isOverdue = bill.dueDate !== null && bill.dueDate.getTime() < asOfTime
    if (input.overdueOnly && !isOverdue) continue

    const entry =
      input.directory.get(bill.payerUserId) ?? fallbackPayerEntry(bill)
    if (
      input.studentStatus !== undefined &&
      entry.studentStatus !== input.studentStatus
    ) {
      continue
    }
    const existing = byPayer.get(bill.payerUserId) ?? {
      payerUserId: bill.payerUserId,
      payerKind: entry.payerKind,
      payerName: entry.name,
      nis: entry.nis,
      registrationNumber: entry.registrationNumber,
      payerCode: entry.payerCode,
      gradeName: entry.gradeName,
      waveName: entry.waveName,
      studentStatus: entry.studentStatus,
      openBillCount: 0,
      runningInstallmentRemainingCents: 0n,
      overdueAmountCents: 0n,
      totalRemainingCents: 0n,
    }

    existing.openBillCount += 1
    if (isOverdue) {
      existing.overdueAmountCents += remainingCents
    } else {
      existing.runningInstallmentRemainingCents += remainingCents
    }
    existing.totalRemainingCents += remainingCents
    byPayer.set(bill.payerUserId, existing)
  }

  const items = [...byPayer.values()].sort((left, right) => {
    if (right.overdueAmountCents !== left.overdueAmountCents) {
      return right.overdueAmountCents > left.overdueAmountCents ? 1 : -1
    }
    if (right.totalRemainingCents !== left.totalRemainingCents) {
      return right.totalRemainingCents > left.totalRemainingCents ? 1 : -1
    }
    const nameCompare = left.payerName.localeCompare(right.payerName)
    return nameCompare !== 0
      ? nameCompare
      : left.payerUserId.localeCompare(right.payerUserId)
  })

  return {
    asOfDate: input.asOfDate,
    items,
    totals: {
      payerCount: items.length,
      openBillCount: items.reduce((sum, item) => sum + item.openBillCount, 0),
      runningInstallmentRemainingCents: sumCents(
        items.map((item) => item.runningInstallmentRemainingCents),
      ),
      overdueAmountCents: sumCents(
        items.map((item) => item.overdueAmountCents),
      ),
      totalRemainingCents: sumCents(
        items.map((item) => item.totalRemainingCents),
      ),
    },
  }
}

export function buildStudentBillsReport(input: {
  asOfDate: Date
  payerInfo: PayerDirectoryEntry
  bills: readonly StudentBillRecord[]
  payments: readonly StudentPaymentRecord[]
  fundId?: string
}): StudentBillsReport {
  const asOfTime = input.asOfDate.getTime()
  let totalBilledCents = 0n
  let totalWaivedCents = 0n
  let totalWrittenOffCents = 0n
  let totalPaidCents = 0n
  let runningInstallmentRemainingCents = 0n
  let overdueAmountCents = 0n
  let billCount = 0

  const ledgerBills: StudentLedgerBillItem[] = input.bills.map((bill) => {
    const remainingAmountCents = effectiveBillRemainingCents(bill, input.fundId)
    const isOverdue =
      bill.status !== 'VOIDED' &&
      remainingAmountCents > 0n &&
      bill.dueDate !== null &&
      bill.dueDate.getTime() < asOfTime

    if (bill.status !== 'VOIDED') {
      billCount += 1
      if (input.fundId !== undefined) {
        const scopedItems = bill.items.filter(
          (i) => !i.isVoided && i.fundId === input.fundId,
        )
        totalBilledCents += sumCents(scopedItems.map((i) => i.amountCents))
        totalWaivedCents += sumCents(
          scopedItems.map((i) => i.waivedAmountCents),
        )
        totalWrittenOffCents += sumCents(
          scopedItems.map((i) => i.writtenOffAmountCents),
        )
        totalPaidCents += sumCents(scopedItems.map((i) => i.paidAmountCents))
      } else {
        totalBilledCents += bill.totalAmountCents
        totalWaivedCents += bill.waivedAmountCents
        totalWrittenOffCents += bill.writtenOffAmountCents
        totalPaidCents += bill.paidAmountCents
      }

      if (remainingAmountCents > 0n) {
        if (isOverdue) {
          overdueAmountCents += remainingAmountCents
        } else {
          runningInstallmentRemainingCents += remainingAmountCents
        }
      }
    }

    return { bill, remainingAmountCents, isOverdue }
  })

  const postedPayments = input.payments.filter((p) => p.status === 'POSTED')
  const voidedCount = input.payments.filter((p) => p.status === 'VOIDED').length

  return {
    asOfDate: input.asOfDate,
    payerInfo: input.payerInfo,
    summary: {
      totalBilledCents,
      totalWaivedCents,
      totalWrittenOffCents,
      totalPaidCents,
      runningInstallmentRemainingCents,
      overdueAmountCents,
      totalRemainingCents:
        runningInstallmentRemainingCents + overdueAmountCents,
      billCount,
    },
    bills: ledgerBills,
    paymentsSummary: {
      totalPostedAmountCents: sumCents(
        postedPayments.map((p) => p.totalAmountCents),
      ),
      postedCount: postedPayments.length,
      voidedCount,
      payments: [...input.payments],
    },
  }
}

export function buildSavingsRecapReport(input: {
  asOfDate: Date
  accounts: readonly SavingsAccountTotalsRecord[]
  studentsByUserId: ReadonlyMap<string, StudentLookupRef>
}): SavingsRecapReport {
  const items: SavingsRecapItem[] = input.accounts.map((account) => {
    const student = input.studentsByUserId.get(account.userId)
    return {
      accountId: account.id,
      userId: account.userId,
      studentId: student?.id ?? null,
      studentName: student?.fullName ?? null,
      nis: student?.nis ?? null,
      gradeName: student?.gradeName ?? null,
      isActive: account.isActive,
      totalDepositsCents: account.totalDepositsCents,
      totalWithdrawalsCents: account.totalWithdrawalsCents,
      currentBalanceCents: account.currentBalanceCents,
    }
  })

  items.sort((left, right) => {
    const leftKey = left.studentName ?? left.nis ?? left.userId
    const rightKey = right.studentName ?? right.nis ?? right.userId
    const cmp = leftKey.localeCompare(rightKey)
    return cmp !== 0 ? cmp : left.accountId.localeCompare(right.accountId)
  })

  return {
    asOfDate: input.asOfDate,
    items,
    totals: {
      accountCount: items.length,
      totalDepositsCents: sumCents(items.map((i) => i.totalDepositsCents)),
      totalWithdrawalsCents: sumCents(
        items.map((i) => i.totalWithdrawalsCents),
      ),
      totalSavingsLiabilityCents: sumCents(
        items.map((i) => i.currentBalanceCents),
      ),
    },
  }
}

export function buildSavingsCardReport(input: {
  asOfDate: Date
  userId: string
  student: StudentLookupRef | null
  account: StudentSavingsAccountRecord | null
  transactions: readonly StudentSavingsTransactionRecord[]
}): SavingsCardReport {
  const posted = input.transactions.filter((tx) => tx.status === 'POSTED')
  const totalDepositsCents = sumCents(
    posted.filter((tx) => tx.type !== 'WITHDRAWAL').map((tx) => tx.amountCents),
  )
  const totalWithdrawalsCents = sumCents(
    posted.filter((tx) => tx.type === 'WITHDRAWAL').map((tx) => tx.amountCents),
  )

  return {
    asOfDate: input.asOfDate,
    accountId: input.account?.id ?? null,
    userId: input.userId,
    studentId: input.student?.id ?? null,
    studentName: input.student?.fullName ?? null,
    nis: input.student?.nis ?? null,
    gradeName: input.student?.gradeName ?? null,
    isActive: input.account?.isActive ?? true,
    totalDepositsCents,
    totalWithdrawalsCents,
    currentBalanceCents: input.account?.currentBalanceCents ?? 0n,
    transactions: [...input.transactions],
  }
}
