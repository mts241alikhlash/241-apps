import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import { IPaymentReadPort } from '../../../../payment/domain/repositories/payment-read.port.js'
import { IPaymentRepository } from '../../../../payment/domain/repositories/payment.repository.js'
import { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import { toWibDate } from '../../../../shared/domain/date.policy.js'
import type { MeFinanceSummary } from '../../../domain/entities/me-finance.entity.js'

const RECENT_PAYMENTS_LIMIT = 5

@Injectable()
export class GetMeFinanceSummaryUseCase {
  constructor(
    private readonly billReads: IBillReadPort,
    private readonly paymentReads: IPaymentReadPort,
    private readonly payments: IPaymentRepository,
    private readonly savings: ISavingsRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(userId: string): Promise<MeFinanceSummary> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const todayWib = toWibDate(new Date(), timeZone)

    const [receivables, paymentSummary, recentPaymentsPage, savingsAccount] =
      await Promise.all([
        this.billReads.getPayerReceivablesSummary(userId, todayWib),
        this.paymentReads.getPayerPaymentSummary(userId),
        this.payments.findPaginated({
          page: 1,
          limit: RECENT_PAYMENTS_LIMIT,
          sortBy: 'paymentDate',
          sortOrder: 'desc',
          payerUserId: userId,
          status: 'POSTED',
        }),
        this.savings.findAccountByUserId(userId),
      ])

    return {
      runningInstallmentRemainingCents:
        receivables.runningInstallmentRemainingCents,
      overdueAmountCents: receivables.overdueAmountCents,
      totalRemainingCents: receivables.totalRemainingCents,
      unpaidBillCount: receivables.unpaidBillCount,
      totalPaidAmountCents: paymentSummary.totalPostedAmountCents,
      paymentCount: paymentSummary.postedCount,
      recentPayments: recentPaymentsPage.data,
      savingsAccountId: savingsAccount?.id ?? null,
      savingsBalanceCents: savingsAccount?.currentBalanceCents ?? 0n,
    }
  }
}
