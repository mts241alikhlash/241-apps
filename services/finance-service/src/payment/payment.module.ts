import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { BillModule } from '../bill/bill.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { CreatePaymentUseCase } from './application/use-cases/create-payment/create-payment.use-case.js'
import { DownloadPaymentProofUseCase } from './application/use-cases/download-payment-proof/download-payment-proof.use-case.js'
import { GetPaymentReceiptUseCase } from './application/use-cases/get-payment-receipt/get-payment-receipt.use-case.js'
import { GetPaymentUseCase } from './application/use-cases/get-payment/get-payment.use-case.js'
import { ListPaymentsUseCase } from './application/use-cases/list-payments/list-payments.use-case.js'
import { UploadPaymentProofUseCase } from './application/use-cases/upload-payment-proof/upload-payment-proof.use-case.js'
import { VoidPaymentUseCase } from './application/use-cases/void-payment/void-payment.use-case.js'
import { IPaymentReadPort } from './domain/repositories/payment-read.port.js'
import { IPaymentRepository } from './domain/repositories/payment.repository.js'
import { PrismaPaymentReadAdapter } from './infrastructure/persistence/prisma/prisma-payment-read.adapter.js'
import { PrismaPaymentRepository } from './infrastructure/persistence/prisma/prisma-payment.repository.js'
import { PaymentProofController } from './presentation/http/payment-proof.controller.js'
import { PaymentWorkflowController } from './presentation/http/payment-workflow.controller.js'
import { PaymentController } from './presentation/http/payment.controller.js'

@Module({
  imports: [LedgerModule, BillModule, CashAccountModule],
  controllers: [
    PaymentProofController,
    PaymentController,
    PaymentWorkflowController,
  ],
  providers: [
    { provide: IPaymentRepository, useClass: PrismaPaymentRepository },
    { provide: IPaymentReadPort, useClass: PrismaPaymentReadAdapter },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListPaymentsUseCase,
    GetPaymentUseCase,
    GetPaymentReceiptUseCase,
    CreatePaymentUseCase,
    VoidPaymentUseCase,
    UploadPaymentProofUseCase,
    DownloadPaymentProofUseCase,
  ],
  exports: [
    IPaymentRepository,
    IPaymentReadPort,
    CreatePaymentUseCase,
    GetPaymentReceiptUseCase,
  ],
})
export class PaymentModule {}
