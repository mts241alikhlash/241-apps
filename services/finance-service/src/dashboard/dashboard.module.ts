import { Module } from '@nestjs/common'
import { BillModule } from '../bill/bill.module.js'
import { BudgetModule } from '../budget/budget.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { SavingsModule } from '../savings/savings.module.js'
import { GetDashboardUseCase } from './application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { IDashboardQueryRepository } from './domain/repositories/dashboard-query.repository.js'
import { PrismaDashboardQueryRepository } from './infrastructure/persistence/prisma/prisma-dashboard-query.repository.js'
import { DashboardController } from './presentation/http/dashboard.controller.js'

@Module({
  imports: [
    CashAccountModule,
    FundModule,
    LedgerModule,
    BillModule,
    SavingsModule,
    BudgetModule,
  ],
  controllers: [DashboardController],
  providers: [
    {
      provide: IDashboardQueryRepository,
      useClass: PrismaDashboardQueryRepository,
    },
    GetDashboardUseCase,
  ],
})
export class DashboardModule {}
