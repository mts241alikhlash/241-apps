import { Module } from '@nestjs/common'
import { BillModule } from '../bill/bill.module.js'
import { PaymentModule } from '../payment/payment.module.js'
import { SavingsModule } from '../savings/savings.module.js'
import { GetMeFinanceSummaryUseCase } from './application/use-cases/get-me-finance-summary/get-me-finance-summary.use-case.js'
import { GetMePaymentReceiptUseCase } from './application/use-cases/get-me-payment-receipt/get-me-payment-receipt.use-case.js'
import { GetMeSavingsUseCase } from './application/use-cases/get-me-savings/get-me-savings.use-case.js'
import { ListMeBillsUseCase } from './application/use-cases/list-me-bills/list-me-bills.use-case.js'
import { ListMePaymentsUseCase } from './application/use-cases/list-me-payments/list-me-payments.use-case.js'
import { MeFinanceController } from './presentation/http/me-finance.controller.js'

@Module({
  imports: [BillModule, PaymentModule, SavingsModule],
  controllers: [MeFinanceController],
  providers: [
    GetMeFinanceSummaryUseCase,
    ListMeBillsUseCase,
    ListMePaymentsUseCase,
    GetMePaymentReceiptUseCase,
    GetMeSavingsUseCase,
  ],
})
export class MeFinanceModule {}
