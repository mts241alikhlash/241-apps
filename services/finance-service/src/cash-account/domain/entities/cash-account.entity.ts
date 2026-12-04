import type { CashAccountType } from '../../../shared/domain/enums.js'

export interface CashAccount {
  id: string
  code: string
  name: string
  type: CashAccountType
  bankName: string | null
  accountNumber: string | null
  accountHolder: string | null
  coaAccountId: string
  isDefault: boolean
  isActive: boolean
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface CashAccountWithBalance extends CashAccount {
  balanceCents: bigint
}
