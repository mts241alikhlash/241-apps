import type { Prisma } from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  StudentPaymentAllocationRecord,
  StudentPaymentRecord,
} from '../../../domain/entities/payment.entity.js'

export const PAYMENT_INCLUDE = {
  proofFile: true,
  allocations: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.StudentPaymentInclude

export type StudentPaymentRow = Prisma.StudentPaymentGetPayload<{
  include: typeof PAYMENT_INCLUDE
}>

export function toStudentPaymentAllocationRecord(
  row: StudentPaymentRow['allocations'][number],
): StudentPaymentAllocationRecord {
  return {
    id: row.id,
    paymentId: row.paymentId,
    billId: row.billId,
    billItemId: row.billItemId,
    amountCents: parseRupiahToCents(row.amount.toString()),
    createdAt: row.createdAt,
  }
}

export function toStudentPaymentRecord(
  row: StudentPaymentRow,
): StudentPaymentRecord {
  return {
    id: row.id,
    receiptNumber: row.receiptNumber,
    paymentDate: row.paymentDate,
    payerUserId: row.payerUserId,
    cashAccountId: row.cashAccountId,
    paymentMethod: row.paymentMethod,
    totalAmountCents: parseRupiahToCents(row.totalAmount.toString()),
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
    note: row.note,
    status: row.status,
    voidReason: row.voidReason,
    receivedBy: row.receivedBy,
    journalEntryId: row.journalEntryId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    allocations: row.allocations.map(toStudentPaymentAllocationRecord),
  }
}
