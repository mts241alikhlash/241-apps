import type {
  StudentSavingsAccount,
  StudentSavingsTransaction,
} from '../../../../generated/prisma/client.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../../../domain/entities/savings.entity.js'

export function toStudentSavingsAccountRecord(
  row: StudentSavingsAccount,
): StudentSavingsAccountRecord {
  return {
    id: row.id,
    userId: row.userId,
    currentBalanceCents: parseRupiahToCents(row.currentBalance.toString()),
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function toStudentSavingsTransactionRecord(
  row: StudentSavingsTransaction,
): StudentSavingsTransactionRecord {
  return {
    id: row.id,
    slipNumber: row.slipNumber,
    savingsAccountId: row.savingsAccountId,
    transactionDate: row.transactionDate,
    type: row.type,
    cashAccountId: row.cashAccountId,
    amountCents: parseRupiahToCents(row.amount.toString()),
    balanceAfterCents: parseRupiahToCents(row.balanceAfter.toString()),
    note: row.note,
    status: row.status,
    voidReason: row.voidReason,
    processedBy: row.processedBy,
    journalEntryId: row.journalEntryId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
