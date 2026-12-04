import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../entities/savings.entity.js'

export interface SavingsAccountTotalsRecord extends StudentSavingsAccountRecord {
  totalDepositsCents: bigint
  totalWithdrawalsCents: bigint
}

export abstract class ISavingsReadPort {
  abstract findAllAccountsWithTotals(filter?: {
    userIds?: readonly string[]
    isActive?: boolean
    asOfDate?: Date
  }): Promise<SavingsAccountTotalsRecord[]>

  abstract findAllTransactionsByAccountId(
    savingsAccountId: string,
    filter?: { fromDate?: Date; toDate?: Date },
  ): Promise<StudentSavingsTransactionRecord[]>
}
