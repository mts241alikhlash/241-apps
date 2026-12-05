import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { AccountModule } from '../account/account.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { SavingsReferenceService } from './application/services/savings-reference.service.js'
import { DepositSavingsUseCase } from './application/use-cases/deposit-savings/deposit-savings.use-case.js'
import { ListSavingsAccountsUseCase } from './application/use-cases/list-savings-accounts/list-savings-accounts.use-case.js'
import { ListStudentSavingsTransactionsUseCase } from './application/use-cases/list-student-savings-transactions/list-student-savings-transactions.use-case.js'
import { VoidSavingsTransactionUseCase } from './application/use-cases/void-savings-transaction/void-savings-transaction.use-case.js'
import { WithdrawSavingsUseCase } from './application/use-cases/withdraw-savings/withdraw-savings.use-case.js'
import { ISavingsReadPort } from './domain/repositories/savings-read.port.js'
import { ISavingsRepository } from './domain/repositories/savings.repository.js'
import { PrismaSavingsReadAdapter } from './infrastructure/persistence/prisma/prisma-savings-read.adapter.js'
import { PrismaSavingsRepository } from './infrastructure/persistence/prisma/prisma-savings.repository.js'
import { SavingsController } from './presentation/http/savings.controller.js'

@Module({
  imports: [LedgerModule, AccountModule, CashAccountModule, FundModule],
  controllers: [SavingsController],
  providers: [
    { provide: ISavingsRepository, useClass: PrismaSavingsRepository },
    { provide: ISavingsReadPort, useClass: PrismaSavingsReadAdapter },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    SavingsReferenceService,
    ListSavingsAccountsUseCase,
    ListStudentSavingsTransactionsUseCase,
    DepositSavingsUseCase,
    WithdrawSavingsUseCase,
    VoidSavingsTransactionUseCase,
  ],
  exports: [ISavingsRepository, ISavingsReadPort],
})
export class SavingsModule {}
