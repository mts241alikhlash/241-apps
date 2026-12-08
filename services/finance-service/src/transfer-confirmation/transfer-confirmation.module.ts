import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { BillModule } from '../bill/bill.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { PaymentModule } from '../payment/payment.module.js'
import { ApproveTransferConfirmationUseCase } from './application/use-cases/approve-transfer-confirmation/approve-transfer-confirmation.use-case.js'
import { CreateMeTransferConfirmationUseCase } from './application/use-cases/create-me-transfer-confirmation/create-me-transfer-confirmation.use-case.js'
import { GetTransferConfirmationProofUseCase } from './application/use-cases/get-transfer-confirmation-proof/get-transfer-confirmation-proof.use-case.js'
import { ListMeBankAccountsUseCase } from './application/use-cases/list-me-bank-accounts/list-me-bank-accounts.use-case.js'
import { ListTransferConfirmationsUseCase } from './application/use-cases/list-transfer-confirmations/list-transfer-confirmations.use-case.js'
import { RejectTransferConfirmationUseCase } from './application/use-cases/reject-transfer-confirmation/reject-transfer-confirmation.use-case.js'
import { ITransferConfirmationRepository } from './domain/repositories/transfer-confirmation.repository.js'
import { PrismaTransferConfirmationRepository } from './infrastructure/persistence/prisma/prisma-transfer-confirmation.repository.js'
import { MeTransferConfirmationController } from './presentation/http/me-transfer-confirmation.controller.js'
import { TransferConfirmationController } from './presentation/http/transfer-confirmation.controller.js'

@Module({
  imports: [LedgerModule, BillModule, CashAccountModule, PaymentModule],
  controllers: [
    MeTransferConfirmationController,
    TransferConfirmationController,
  ],
  providers: [
    {
      provide: ITransferConfirmationRepository,
      useClass: PrismaTransferConfirmationRepository,
    },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListMeBankAccountsUseCase,
    CreateMeTransferConfirmationUseCase,
    ListTransferConfirmationsUseCase,
    GetTransferConfirmationProofUseCase,
    ApproveTransferConfirmationUseCase,
    RejectTransferConfirmationUseCase,
  ],
})
export class TransferConfirmationModule {}
