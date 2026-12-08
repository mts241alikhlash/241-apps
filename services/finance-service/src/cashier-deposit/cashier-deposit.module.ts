import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { LedgerModule } from '../ledger/ledger.module.js'
import { CreateCashierDepositUseCase } from './application/use-cases/create-cashier-deposit/create-cashier-deposit.use-case.js'
import { GetCashierDepositUseCase } from './application/use-cases/get-cashier-deposit/get-cashier-deposit.use-case.js'
import { ListCashierDepositsUseCase } from './application/use-cases/list-cashier-deposits/list-cashier-deposits.use-case.js'
import { ListUnremittedPaymentsUseCase } from './application/use-cases/list-unremitted-payments/list-unremitted-payments.use-case.js'
import { ReceiveCashierDepositUseCase } from './application/use-cases/receive-cashier-deposit/receive-cashier-deposit.use-case.js'
import { RejectCashierDepositUseCase } from './application/use-cases/reject-cashier-deposit/reject-cashier-deposit.use-case.js'
import { SubmitCashierDepositUseCase } from './application/use-cases/submit-cashier-deposit/submit-cashier-deposit.use-case.js'
import { UpdateCashierDepositUseCase } from './application/use-cases/update-cashier-deposit/update-cashier-deposit.use-case.js'
import { ICashierDepositRepository } from './domain/repositories/cashier-deposit.repository.js'
import { PrismaCashierDepositRepository } from './infrastructure/persistence/prisma/prisma-cashier-deposit.repository.js'
import { CashierDepositController } from './presentation/http/cashier-deposit.controller.js'

@Module({
  imports: [LedgerModule],
  controllers: [CashierDepositController],
  providers: [
    {
      provide: ICashierDepositRepository,
      useClass: PrismaCashierDepositRepository,
    },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListUnremittedPaymentsUseCase,
    ListCashierDepositsUseCase,
    GetCashierDepositUseCase,
    CreateCashierDepositUseCase,
    UpdateCashierDepositUseCase,
    SubmitCashierDepositUseCase,
    ReceiveCashierDepositUseCase,
    RejectCashierDepositUseCase,
  ],
})
export class CashierDepositModule {}
