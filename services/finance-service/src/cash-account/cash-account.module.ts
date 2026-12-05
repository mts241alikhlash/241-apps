import { Module } from '@nestjs/common'
import { AccountModule } from '../account/account.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { CreateCashAccountUseCase } from './application/use-cases/create-cash-account/create-cash-account.use-case.js'
import { ListCashAccountsUseCase } from './application/use-cases/list-cash-accounts/list-cash-accounts.use-case.js'
import { SetCashAccountStatusUseCase } from './application/use-cases/set-cash-account-status/set-cash-account-status.use-case.js'
import { UpdateCashAccountUseCase } from './application/use-cases/update-cash-account/update-cash-account.use-case.js'
import { ICashAccountRepository } from './domain/repositories/cash-account.repository.js'
import { PrismaCashAccountRepository } from './infrastructure/persistence/prisma/prisma-cash-account.repository.js'
import { CashAccountController } from './presentation/http/cash-account.controller.js'

@Module({
  imports: [AccountModule, LedgerModule],
  controllers: [CashAccountController],
  providers: [
    { provide: ICashAccountRepository, useClass: PrismaCashAccountRepository },
    ListCashAccountsUseCase,
    CreateCashAccountUseCase,
    UpdateCashAccountUseCase,
    SetCashAccountStatusUseCase,
  ],
  exports: [ICashAccountRepository],
})
export class CashAccountModule {}
