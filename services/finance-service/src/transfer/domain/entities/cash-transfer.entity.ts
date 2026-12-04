import type { TransferStatus } from '../../../shared/domain/enums.js'

export interface CashTransferRecord {
  id: string
  documentNumber: string
  transferDate: Date
  fromCashAccountId: string
  toCashAccountId: string
  fundId: string
  amountCents: bigint
  description: string
  status: TransferStatus
  createdBy: string
  voidReason: string | null
  journalEntryId: string | null
  createdAt: Date
  updatedAt: Date
}
