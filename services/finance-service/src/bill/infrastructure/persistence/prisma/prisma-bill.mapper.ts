import type { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  StudentBillAdjustmentRecord,
  StudentBillItemRecord,
  StudentBillRecord,
} from '../../../domain/entities/bill.entity.js'

export const BILL_INCLUDE = {
  items: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
  adjustments: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.StudentBillInclude

export type StudentBillRow = Prisma.StudentBillGetPayload<{
  include: typeof BILL_INCLUDE
}>

export function toStudentBillItemRecord(
  row: StudentBillRow['items'][number],
): StudentBillItemRecord {
  return {
    id: row.id,
    billId: row.billId,
    payerUserId: row.payerUserId,
    feeTypeId: row.feeTypeId,
    fundId: row.fundId,
    categoryId: row.categoryId,
    receivableCoaId: row.receivableCoaId,
    revenueCoaId: row.revenueCoaId,
    description: row.description,
    periodYear: row.periodYear,
    periodMonth: row.periodMonth,
    amountCents: parseRupiahToCents(row.amount.toString()),
    waivedAmountCents: parseRupiahToCents(row.waivedAmount.toString()),
    writtenOffAmountCents: parseRupiahToCents(row.writtenOffAmount.toString()),
    paidAmountCents: parseRupiahToCents(row.paidAmount.toString()),
    isVoided: row.isVoided,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function toStudentBillAdjustmentRecord(
  row: StudentBillRow['adjustments'][number],
): StudentBillAdjustmentRecord {
  return {
    id: row.id,
    billId: row.billId,
    billItemId: row.billItemId,
    kind: row.kind,
    amountCents: parseRupiahToCents(row.amount.toString()),
    reason: row.reason,
    approvedBy: row.approvedBy,
    journalEntryId: row.journalEntryId,
    createdAt: row.createdAt,
  }
}

export function toStudentBillRecord(row: StudentBillRow): StudentBillRecord {
  return {
    id: row.id,
    billNumber: row.billNumber,
    payerUserId: row.payerUserId,
    payerKind: row.payerKind,
    payerNameSnapshot: row.payerNameSnapshot,
    payerCodeSnapshot: row.payerCodeSnapshot,
    admissionApplicationId: row.admissionApplicationId,
    studentId: row.studentId,
    academicYearId: row.academicYearId,
    semesterId: row.semesterId,
    periodYear: row.periodYear,
    periodMonth: row.periodMonth,
    issueDate: row.issueDate,
    dueDate: row.dueDate,
    isOpeningBalance: row.isOpeningBalance,
    feePackageId: row.feePackageId,
    totalAmountCents: parseRupiahToCents(row.totalAmount.toString()),
    waivedAmountCents: parseRupiahToCents(row.waivedAmount.toString()),
    writtenOffAmountCents: parseRupiahToCents(row.writtenOffAmount.toString()),
    paidAmountCents: parseRupiahToCents(row.paidAmount.toString()),
    status: row.status,
    maxInstallmentSemesters: row.maxInstallmentSemesters,
    note: row.note,
    voidReason: row.voidReason,
    issueJournalEntryId: row.issueJournalEntryId,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    items: row.items.map(toStudentBillItemRecord),
    adjustments: row.adjustments.map(toStudentBillAdjustmentRecord),
  }
}
