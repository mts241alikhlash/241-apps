import type { PaginationMeta } from '@mts241alikhlash/nest-core/domain'
import type { StudentPaymentRecord } from '../../../payment/domain/entities/payment.entity.js'
import type { StudentSavingsTransactionRecord } from '../../../savings/domain/entities/savings.entity.js'

export interface MeFinanceSummary {
  runningInstallmentRemainingCents: bigint
  overdueAmountCents: bigint
  totalRemainingCents: bigint
  unpaidBillCount: number
  totalPaidAmountCents: bigint
  paymentCount: number
  recentPayments: StudentPaymentRecord[]
  savingsAccountId: string | null
  savingsBalanceCents: bigint
}

export interface MeSavingsMeta extends PaginationMeta {
  accountId: string | null
  userId: string
  currentBalanceCents: bigint
  isActive: boolean
}

export interface MeSavingsResult {
  data: StudentSavingsTransactionRecord[]
  meta: MeSavingsMeta
}
