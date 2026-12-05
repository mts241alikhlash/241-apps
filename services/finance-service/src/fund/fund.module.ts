import { Module } from '@nestjs/common'
import { AccountModule } from '../account/account.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { CreateFundUseCase } from './application/use-cases/create-fund/create-fund.use-case.js'
import { CreateTransactionCategoryUseCase } from './application/use-cases/create-transaction-category/create-transaction-category.use-case.js'
import { DeleteFundUseCase } from './application/use-cases/delete-fund/delete-fund.use-case.js'
import { ListFundsUseCase } from './application/use-cases/list-funds/list-funds.use-case.js'
import { ListTransactionCategoriesUseCase } from './application/use-cases/list-transaction-categories/list-transaction-categories.use-case.js'
import { SetFundStatusUseCase } from './application/use-cases/set-fund-status/set-fund-status.use-case.js'
import { SetTransactionCategoryStatusUseCase } from './application/use-cases/set-transaction-category-status/set-transaction-category-status.use-case.js'
import { UpdateFundUseCase } from './application/use-cases/update-fund/update-fund.use-case.js'
import { UpdateTransactionCategoryUseCase } from './application/use-cases/update-transaction-category/update-transaction-category.use-case.js'
import { IFundRepository } from './domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from './domain/repositories/transaction-category.repository.js'
import { PrismaFundRepository } from './infrastructure/persistence/prisma/prisma-fund.repository.js'
import { PrismaTransactionCategoryRepository } from './infrastructure/persistence/prisma/prisma-transaction-category.repository.js'
import { FundController } from './presentation/http/fund.controller.js'
import { TransactionCategoryController } from './presentation/http/transaction-category.controller.js'

@Module({
  imports: [AccountModule, LedgerModule],
  controllers: [FundController, TransactionCategoryController],
  providers: [
    { provide: IFundRepository, useClass: PrismaFundRepository },
    {
      provide: ITransactionCategoryRepository,
      useClass: PrismaTransactionCategoryRepository,
    },
    ListFundsUseCase,
    CreateFundUseCase,
    UpdateFundUseCase,
    SetFundStatusUseCase,
    DeleteFundUseCase,
    ListTransactionCategoriesUseCase,
    CreateTransactionCategoryUseCase,
    UpdateTransactionCategoryUseCase,
    SetTransactionCategoryStatusUseCase,
  ],
  exports: [IFundRepository, ITransactionCategoryRepository],
})
export class FundModule {}
