import type { StudentPaymentRecord } from '../entities/payment.entity.js'

export interface PayerPaymentSummary {
  totalPostedAmountCents: bigint
  postedCount: number
  voidedCount: number
}

export abstract class IPaymentReadPort {
  abstract getPayerPaymentSummary(
    payerUserId: string,
  ): Promise<PayerPaymentSummary>

  abstract findAllByPayerUserId(
    payerUserId: string,
  ): Promise<StudentPaymentRecord[]>
}
