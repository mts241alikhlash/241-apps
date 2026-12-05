import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { BudgetModule } from '../budget/budget.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { ApproveCashTransactionUseCase } from './application/use-cases/approve-cash-transaction/approve-cash-transaction.use-case.js'
import { CreateCashTransactionUseCase } from './application/use-cases/create-cash-transaction/create-cash-transaction.use-case.js'
import { DownloadCashTransactionProofUseCase } from './application/use-cases/download-cash-transaction-proof/download-cash-transaction-proof.use-case.js'
import { GetCashTransactionUseCase } from './application/use-cases/get-cash-transaction/get-cash-transaction.use-case.js'
import { ListCashTransactionsUseCase } from './application/use-cases/list-cash-transactions/list-cash-transactions.use-case.js'
import { RejectCashTransactionUseCase } from './application/use-cases/reject-cash-transaction/reject-cash-transaction.use-case.js'
import { SubmitCashTransactionUseCase } from './application/use-cases/submit-cash-transaction/submit-cash-transaction.use-case.js'
import { UpdateCashTransactionUseCase } from './application/use-cases/update-cash-transaction/update-cash-transaction.use-case.js'
import { UploadCashTransactionProofUseCase } from './application/use-cases/upload-cash-transaction-proof/upload-cash-transaction-proof.use-case.js'
import { VoidCashTransactionUseCase } from './application/use-cases/void-cash-transaction/void-cash-transaction.use-case.js'
import { ICashTransactionRepository } from './domain/repositories/cash-transaction.repository.js'
import { PrismaCashTransactionRepository } from './infrastructure/persistence/prisma/prisma-cash-transaction.repository.js'
import { CashTransactionProofController } from './presentation/http/cash-transaction-proof.controller.js'
import { CashTransactionWorkflowController } from './presentation/http/cash-transaction-workflow.controller.js'
import { CashTransactionController } from './presentation/http/cash-transaction.controller.js'

@Module({
  imports: [LedgerModule, CashAccountModule, FundModule, BudgetModule],
  controllers: [
    CashTransactionProofController,
    CashTransactionController,
    CashTransactionWorkflowController,
  ],
  providers: [
    {
      provide: ICashTransactionRepository,
      useClass: PrismaCashTransactionRepository,
    },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListCashTransactionsUseCase,
    GetCashTransactionUseCase,
    CreateCashTransactionUseCase,
    UpdateCashTransactionUseCase,
    SubmitCashTransactionUseCase,
    ApproveCashTransactionUseCase,
    RejectCashTransactionUseCase,
    VoidCashTransactionUseCase,
    UploadCashTransactionProofUseCase,
    DownloadCashTransactionProofUseCase,
  ],
  exports: [ICashTransactionRepository],
})
export class CashTransactionModule {}
