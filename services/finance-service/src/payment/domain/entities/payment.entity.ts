import type {
  PaymentMethod,
  PaymentStatus,
} from '../../../shared/domain/enums.js'

export interface PaymentProofFileRecord {
  id: string
  originalName: string
  mimeType: string
  sizeBytes: number
  storageKey: string
  uploadedBy: string
  createdAt: Date
}

export interface StudentPaymentAllocationRecord {
  id: string
  paymentId: string
  billId: string
  billItemId: string
  amountCents: bigint
  createdAt: Date
}

export interface StudentPaymentRecord {
  id: string
  receiptNumber: string
  paymentDate: Date
  payerUserId: string
  cashAccountId: string
  paymentMethod: PaymentMethod
  totalAmountCents: bigint
  proofFileId: string | null
  proofFile: PaymentProofFileRecord | null
  note: string | null
  status: PaymentStatus
  voidReason: string | null
  receivedBy: string
  journalEntryId: string
  createdAt: Date
  updatedAt: Date
  allocations: StudentPaymentAllocationRecord[]
}
