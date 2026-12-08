import type {
  CashAccountType,
  CashierDepositSourceType,
  CashierDepositStatus,
  CategoryDirection,
  PaymentMethod,
  SavingsTxType,
} from '../../../shared/domain/enums.js'

export interface CashierDepositSourceRef {
  sourceType: CashierDepositSourceType
  sourceId: string
}

export interface UnremittedCashReceiptRecord {
  sourceType: CashierDepositSourceType
  sourceId: string
  documentNumber: string
  transactionDate: Date
  description: string
  counterpartyUserId: string | null
  counterpartyName: string
  counterpartyCode: string
  cashAccountId: string
  cashAccountName: string
  amountCents: bigint
  actorId: string
  note: string | null
  createdAt: Date
}

export interface DepositCandidateSourceRecord {
  sourceType: CashierDepositSourceType
  sourceId: string
  documentNumber: string
  sourceStatus: string
  cashAccountType: CashAccountType
  paymentMethod: PaymentMethod | null
  savingsType: SavingsTxType | null
  cashDirection: CategoryDirection | null
  amountCents: bigint
  activeDepositId: string | null
}

export interface CashierDepositItemRecord {
  id: string
  depositId: string
  sourceType: CashierDepositSourceType
  sourceId: string
  documentNumber: string
  transactionDate: Date
  description: string
  counterpartyUserId: string | null
  counterpartyName: string
  counterpartyCode: string
  sourceStatus: string
  amountCents: bigint
  isActive: boolean
  createdAt: Date
}

export interface CashierDepositRecord {
  id: string
  depositNumber: string
  depositDate: Date
  submittedBy: string
  submittedAt: Date | null
  receivedBy: string | null
  receivedAt: Date | null
  totalAmountCents: bigint
  status: CashierDepositStatus
  note: string | null
  rejectionReason: string | null
  createdAt: Date
  updatedAt: Date
  items: CashierDepositItemRecord[]
}
