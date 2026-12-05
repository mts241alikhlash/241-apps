import type {
  SavingsTxStatus,
  SavingsTxType,
} from '../../../shared/domain/enums.js'

export interface StudentSavingsAccountRecord {
  id: string
  userId: string
  currentBalanceCents: bigint
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface StudentSavingsTransactionRecord {
  id: string
  slipNumber: string
  savingsAccountId: string
  transactionDate: Date
  type: SavingsTxType
  cashAccountId: string
  amountCents: bigint
  balanceAfterCents: bigint
  note: string | null
  status: SavingsTxStatus
  voidReason: string | null
  processedBy: string
  journalEntryId: string
  createdAt: Date
  updatedAt: Date
}
