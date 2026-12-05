import type {
  CashTransactionStatus,
  CategoryDirection,
} from '../../../shared/domain/enums.js'

export interface FinanceProofFileRecord {
  id: string
  originalName: string
  mimeType: string
  sizeBytes: number
  storageKey: string
  uploadedBy: string
  createdAt: Date
}

export interface CashTransactionRecord {
  id: string
  documentNumber: string
  direction: CategoryDirection
  transactionDate: Date
  cashAccountId: string
  fundId: string
  categoryId: string
  amountCents: bigint
  description: string
  counterparty: string | null
  proofFileId: string | null
  proofFile: FinanceProofFileRecord | null
  status: CashTransactionStatus
  budgetWarningConfirmed: boolean
  createdBy: string
  submittedAt: Date | null
  approvedBy: string | null
  approvedAt: Date | null
  rejectionReason: string | null
  voidReason: string | null
  journalEntryId: string | null
  createdAt: Date
  updatedAt: Date
}
