import type { Prisma } from '../../../../../generated/prisma/client.js'
import type { PaymentQueueRow } from '../../../domain/repositories/admission-payment-queue-repository.js'

export const ROW_SELECT = {
  id: true,
  amount: true,
  status: true,
  note: true,
  bankName: true,
  senderAccountName: true,
  transferDate: true,
  verifiedById: true,
  verifiedAt: true,
  updatedAt: true,
  bankAccount: {
    select: {
      id: true,
      bankName: true,
      accountNumber: true,
      accountHolder: true,
    },
  },
  proofFile: {
    select: {
      id: true,
      filename: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      storageKey: true,
      uploadedBy: true,
    },
  },
  application: {
    select: {
      id: true,
      userId: true,
      registrationNumber: true,
      fullName: true,
      status: true,
      wave: { select: { id: true, name: true } },
    },
  },
} as const

export const INTERNAL_SELECT = {
  id: true,
  amount: true,
  status: true,
  transferDate: true,
  verifiedAt: true,
  bankAccount: {
    select: {
      id: true,
      bankName: true,
      accountNumber: true,
      accountHolder: true,
    },
  },
  application: {
    select: {
      id: true,
      registrationNumber: true,
      fullName: true,
      wave: { select: { name: true } },
    },
  },
} as const

export type QueueSelectRow = Prisma.AdmissionPaymentGetPayload<{
  select: typeof ROW_SELECT
}>

export function toQueueRow(record: QueueSelectRow): PaymentQueueRow {
  const { application, proofFile } = record
  return {
    paymentId: record.id,
    applicationId: application.id,
    registrationNumber: application.registrationNumber,
    applicantName: application.fullName,
    applicationStatus: application.status,
    waveId: application.wave.id,
    waveName: application.wave.name,
    amount: record.amount,
    status: record.status,
    note: record.note,
    bankName: record.bankName,
    senderAccountName: record.senderAccountName,
    transferDate: record.transferDate,
    bankAccount: record.bankAccount,
    proofFile: proofFile
      ? {
          id: proofFile.id,
          filename: proofFile.filename,
          originalName: proofFile.originalName,
          mimeType: proofFile.mimeType,
          sizeBytes: proofFile.sizeBytes,
          storageKey: proofFile.storageKey,
        }
      : null,
    proofUploadedByStaff: proofFile
      ? proofFile.uploadedBy !== application.userId
      : false,
    verifiedById: record.verifiedById,
    verifiedAt: record.verifiedAt,
    updatedAt: record.updatedAt,
  }
}
