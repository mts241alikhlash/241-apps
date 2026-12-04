import { Module } from '@nestjs/common'
import { CreateAccountUseCase } from './application/use-cases/create-account/create-account.use-case.js'
import { DeleteAccountUseCase } from './application/use-cases/delete-account/delete-account.use-case.js'
import { ListAccountsUseCase } from './application/use-cases/list-accounts/list-accounts.use-case.js'
import { SetAccountStatusUseCase } from './application/use-cases/set-account-status/set-account-status.use-case.js'
import { UpdateAccountUseCase } from './application/use-cases/update-account/update-account.use-case.js'
import { IAccountRepository } from './domain/repositories/account.repository.js'
import { PrismaAccountRepository } from './infrastructure/persistence/prisma/prisma-account.repository.js'
import { AccountController } from './presentation/http/account.controller.js'

@Module({
  controllers: [AccountController],
  providers: [
    { provide: IAccountRepository, useClass: PrismaAccountRepository },
    ListAccountsUseCase,
    CreateAccountUseCase,
    UpdateAccountUseCase,
    SetAccountStatusUseCase,
    DeleteAccountUseCase,
  ],
  exports: [IAccountRepository],
})
export class AccountModule {}
