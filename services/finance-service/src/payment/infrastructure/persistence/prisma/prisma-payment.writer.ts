import type { Prisma } from '../../../../generated/prisma/client.js'
import { centsToDecimalString } from '../../../../shared/domain/money.policy.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type {
  AttachPaymentProofRepoInput,
  AttachPaymentProofResult,
  CreatePaymentRepoInput,
  VoidPaymentRepoInput,
} from '../../../domain/repositories/payment.repository.js'
import {
  PAYMENT_INCLUDE,
  toStudentPaymentRecord,
} from './prisma-payment.mapper.js'

export async function insertPayment(
  client: Prisma.TransactionClient,
  input: CreatePaymentRepoInput,
): Promise<StudentPaymentRecord> {
  const baseTime = Date.now()
  const created = await client.studentPayment.create({
    data: {
      id: input.id,
      receiptNumber: input.receiptNumber,
      paymentDate: input.paymentDate,
      payerUserId: input.payerUserId,
      cashAccountId: input.cashAccountId,
      paymentMethod: input.paymentMethod,
      totalAmount: centsToDecimalString(input.totalAmountCents),
      proofFileId: input.proofFileId ?? null,
      note: input.note,
      status: 'POSTED',
      receivedBy: input.receivedBy,
      journalEntryId: input.journalEntryId,
      allocations: {
        create: input.allocations.map((alloc, index) => ({
          id: alloc.id,
          billId: alloc.billId,
          billItemId: alloc.billItemId,
          amount: centsToDecimalString(alloc.amountCents),
          createdAt: new Date(baseTime + index),
        })),
      },
    },
    include: PAYMENT_INCLUDE,
  })
  return toStudentPaymentRecord(created)
}

export async function voidPaymentRecord(
  client: Prisma.TransactionClient,
  input: VoidPaymentRepoInput,
): Promise<StudentPaymentRecord> {
  const updated = await client.studentPayment.update({
    where: { id: input.id },
    data: {
      status: 'VOIDED',
      voidReason: input.voidReason,
    },
    include: PAYMENT_INCLUDE,
  })
  return toStudentPaymentRecord(updated)
}

export async function attachPaymentProof(
  client: Prisma.TransactionClient,
  input: AttachPaymentProofRepoInput,
): Promise<AttachPaymentProofResult> {
  const previous = await client.studentPayment.findUnique({
    where: { id: input.paymentId },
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

  const updated = await client.studentPayment.update({
    where: { id: input.paymentId },
    data: { proofFileId: input.proofFile.id },
    include: PAYMENT_INCLUDE,
  })

  let replacedStorageKey: string | null = null
  if (previous?.proofFile) {
    const [txRefCount, paymentRefCount, transferConfirmationRefCount] =
      await Promise.all([
        client.cashTransaction.count({
          where: { proofFileId: previous.proofFile.id },
        }),
        client.studentPayment.count({
          where: { proofFileId: previous.proofFile.id },
        }),
        client.transferConfirmation.count({
          where: { proofFileId: previous.proofFile.id },
        }),
      ])
    if (txRefCount + paymentRefCount + transferConfirmationRefCount === 0) {
      await client.financeProofFile.delete({
        where: { id: previous.proofFile.id },
      })
      replacedStorageKey = previous.proofFile.storageKey
    }
  }

  return {
    payment: toStudentPaymentRecord(updated),
    replacedStorageKey,
  }
}
