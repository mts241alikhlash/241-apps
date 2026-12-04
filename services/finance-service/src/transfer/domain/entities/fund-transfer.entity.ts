import type { TransferStatus } from '../../../shared/domain/enums.js'

export interface FundTransferRecord {
  id: string
  documentNumber: string
  transferDate: Date
  cashAccountId: string
  fromFundId: string
  toFundId: string
  amountCents: bigint
  description: string
  status: TransferStatus
  createdBy: string
  voidReason: string | null
  journalEntryId: string | null
  createdAt: Date
  updatedAt: Date
}
