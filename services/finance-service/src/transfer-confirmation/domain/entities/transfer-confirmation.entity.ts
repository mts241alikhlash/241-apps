import type {
  PayerKind,
  TransferConfirmationStatus,
} from '../../../shared/domain/enums.js'

export interface TransferConfirmationProofFileRecord {
  id: string
  originalName: string
  mimeType: string
  sizeBytes: number
  storageKey: string
  uploadedBy: string
  createdAt: Date
}

export interface TransferConfirmationItemRecord {
  id: string
  confirmationId: string
  billId: string
  billNumber: string
  billItemId: string
  billItemDescription: string
  amountCents: bigint
  createdAt: Date
}

export interface TransferConfirmationRecord {
  id: string
  confirmationNumber: string
  payerUserId: string
  payerKind: PayerKind | null
  payerName: string
  payerCode: string
  targetCashAccountId: string
  targetCashAccountName: string
  targetBankName: string | null
  targetAccountNumber: string | null
  transferDate: Date
  amountCents: bigint
  proofFileId: string
  proofFile: TransferConfirmationProofFileRecord
  note: string | null
  status: TransferConfirmationStatus
  rejectionReason: string | null
  reviewedBy: string | null
  reviewedAt: Date | null
  studentPaymentId: string | null
  studentPaymentReceiptNumber: string | null
  createdAt: Date
  updatedAt: Date
  items: TransferConfirmationItemRecord[]
}
