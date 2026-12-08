import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import type { StudentPaymentRecord } from '../../../payment/domain/entities/payment.entity.js'
import type { StudentStatusFilter } from '../../../platform/student-lookup/student-lookup.port.js'
import type { StudentSavingsTransactionRecord } from '../../../savings/domain/entities/savings.entity.js'
import type { PayerKind } from '../../../shared/domain/enums.js'

export interface PayerDirectoryEntry {
  userId: string
  payerKind: PayerKind
  name: string
  nis: string | null
  registrationNumber: string | null
  payerCode: string
  gradeName: string | null
  waveName: string | null
  studentId: string | null
  admissionApplicationId: string | null
  studentStatus: StudentStatusFilter | null
}

export interface ArrearsPayerItem {
  payerUserId: string
  payerKind: PayerKind
  payerName: string
  nis: string | null
  registrationNumber: string | null
  payerCode: string
  gradeName: string | null
  waveName: string | null
  studentStatus: StudentStatusFilter | null
  openBillCount: number
  runningInstallmentRemainingCents: bigint
  overdueAmountCents: bigint
  totalRemainingCents: bigint
}

export interface ArrearsReportTotals {
  payerCount: number
  openBillCount: number
  runningInstallmentRemainingCents: bigint
  overdueAmountCents: bigint
  totalRemainingCents: bigint
}

export interface ArrearsReport {
  asOfDate: Date
  items: ArrearsPayerItem[]
  totals: ArrearsReportTotals
}

export interface StudentLedgerBillItem {
  bill: StudentBillRecord
  remainingAmountCents: bigint
  isOverdue: boolean
}

export interface StudentBillsReportSummary {
  totalBilledCents: bigint
  totalWaivedCents: bigint
  totalWrittenOffCents: bigint
  totalPaidCents: bigint
  runningInstallmentRemainingCents: bigint
  overdueAmountCents: bigint
  totalRemainingCents: bigint
  billCount: number
}

export interface StudentBillsPaymentsSummary {
  totalPostedAmountCents: bigint
  postedCount: number
  voidedCount: number
  payments: StudentPaymentRecord[]
}

export interface StudentBillsReport {
  asOfDate: Date
  payerInfo: PayerDirectoryEntry
  summary: StudentBillsReportSummary
  bills: StudentLedgerBillItem[]
  paymentsSummary: StudentBillsPaymentsSummary
}

export interface SavingsRecapItem {
  accountId: string
  userId: string
  studentId: string | null
  studentName: string | null
  nis: string | null
  gradeName: string | null
  isActive: boolean
  totalDepositsCents: bigint
  totalWithdrawalsCents: bigint
  currentBalanceCents: bigint
}

export interface SavingsRecapTotals {
  accountCount: number
  totalDepositsCents: bigint
  totalWithdrawalsCents: bigint
  totalSavingsLiabilityCents: bigint
}

export interface SavingsRecapReport {
  asOfDate: Date
  items: SavingsRecapItem[]
  totals: SavingsRecapTotals
}

export interface SavingsCardReport {
  asOfDate: Date
  accountId: string | null
  userId: string
  studentId: string | null
  studentName: string | null
  nis: string | null
  gradeName: string | null
  isActive: boolean
  totalDepositsCents: bigint
  totalWithdrawalsCents: bigint
  currentBalanceCents: bigint
  transactions: StudentSavingsTransactionRecord[]
}
