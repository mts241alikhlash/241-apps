import type { Prisma } from '../../../../generated/prisma/client.js'
import { centsToDecimalString } from '../../../../shared/domain/money.policy.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type {
  ApproveCashTransactionRepoInput,
  AttachProofFileRepoInput,
  AttachProofFileResult,
  CreateCashTransactionRepoInput,
  RejectCashTransactionRepoInput,
  SubmitCashTransactionRepoInput,
  UpdateCashTransactionRepoInput,
  VoidCashTransactionRepoInput,
} from '../../../domain/repositories/cash-transaction.repository.js'
import {
  CASH_TRANSACTION_INCLUDE,
  toCashTransactionRecord,
} from './prisma-cash-transaction.where.js'

export async function insertCashTransaction(
  client: Prisma.TransactionClient,
  input: CreateCashTransactionRepoInput,
): Promise<CashTransactionRecord> {
  const row = await client.cashTransaction.create({
    data: {
      id: input.id,
      documentNumber: input.documentNumber,
      direction: input.direction,
      transactionDate: input.transactionDate,
      cashAccountId: input.cashAccountId,
      fundId: input.fundId,
      categoryId: input.categoryId,
      amount: centsToDecimalString(input.amountCents),
      description: input.description,
      counterparty: input.counterparty,
      status: input.status,
      budgetWarningConfirmed: input.budgetWarningConfirmed,
      createdBy: input.createdBy,
      submittedAt: input.submittedAt,
      approvedBy: input.approvedBy,
      approvedAt: input.approvedAt,
      journalEntryId: input.journalEntryId,
    },
    include: CASH_TRANSACTION_INCLUDE,
  })
  return toCashTransactionRecord(row)
}

export async function updateCashTransactionFields(
  client: Prisma.TransactionClient,
  id: string,
  input: UpdateCashTransactionRepoInput,
): Promise<CashTransactionRecord> {
  const row = await client.cashTransaction.update({
    where: { id },
    data: {
      transactionDate: input.transactionDate,
      cashAccountId: input.cashAccountId,
      fundId: input.fundId,
      categoryId: input.categoryId,
      amount: centsToDecimalString(input.amountCents),
      description: input.description,
      counterparty: input.counterparty,
      status: input.status,
      rejectionReason: input.rejectionReason,
    },
    include: CASH_TRANSACTION_INCLUDE,
  })
  return toCashTransactionRecord(row)
}

export async function submitCashTransactionRecord(
  client: Prisma.TransactionClient,
  input: SubmitCashTransactionRepoInput,
): Promise<CashTransactionRecord> {
  const row = await client.cashTransaction.update({
    where: { id: input.id },
    data: {
      status: 'PENDING_APPROVAL',
      submittedAt: input.submittedAt,
      rejectionReason: null,
    },
    include: CASH_TRANSACTION_INCLUDE,
  })
  return toCashTransactionRecord(row)
}

export async function approveCashTransactionRecord(
  client: Prisma.TransactionClient,
  input: ApproveCashTransactionRepoInput,
): Promise<CashTransactionRecord> {
  const row = await client.cashTransaction.update({
    where: { id: input.id },
    data: {
      status: 'APPROVED',
      approvedBy: input.approvedBy,
      approvedAt: input.approvedAt,
      journalEntryId: input.journalEntryId,
      budgetWarningConfirmed: input.budgetWarningConfirmed,
    },
    include: CASH_TRANSACTION_INCLUDE,
  })
  return toCashTransactionRecord(row)
}

export async function rejectCashTransactionRecord(
  client: Prisma.TransactionClient,
  input: RejectCashTransactionRepoInput,
): Promise<CashTransactionRecord> {
  const row = await client.cashTransaction.update({
    where: { id: input.id },
    data: {
      status: 'REJECTED',
      rejectionReason: input.rejectionReason,
    },
    include: CASH_TRANSACTION_INCLUDE,
  })
  return toCashTransactionRecord(row)
}

export async function voidCashTransactionRecord(
  client: Prisma.TransactionClient,
  input: VoidCashTransactionRepoInput,
): Promise<CashTransactionRecord> {
  const row = await client.cashTransaction.update({
    where: { id: input.id },
    data: {
      status: 'VOIDED',
      voidReason: input.voidReason,
    },
    include: CASH_TRANSACTION_INCLUDE,
  })
  return toCashTransactionRecord(row)
}

export async function attachCashTransactionProof(
  client: Prisma.TransactionClient,
  input: AttachProofFileRepoInput,
): Promise<AttachProofFileResult> {
  const previous = await client.cashTransaction.findUnique({
    where: { id: input.transactionId },
    select: { proofFile: { select: { id: true, storageKey: true } } },
  })

  await client.financeProofFile.create({
    data: {
      id: input.proofFile.id,
      originalName: input.proofFile.originalName,
      mimeType: input.proofFile.mimeType,
      sizeBytes: input.proofFile.sizeBytes,
      storageKey: input.proofFile.storageKey,
      uploadedBy: input.proofFile.uploadedBy,
    },
  })

  const updated = await client.cashTransaction.update({
    where: { id: input.transactionId },
    data: { proofFileId: input.proofFile.id },
    include: CASH_TRANSACTION_INCLUDE,
  })

  let replacedStorageKey: string | null = null
  if (previous?.proofFile) {
    const refCount = await client.cashTransaction.count({
      where: { proofFileId: previous.proofFile.id },
    })
    if (refCount === 0) {
      await client.financeProofFile.delete({
        where: { id: previous.proofFile.id },
      })
      replacedStorageKey = previous.proofFile.storageKey
    }
  }

  return {
    transaction: toCashTransactionRecord(updated),
    replacedStorageKey,
  }
}
