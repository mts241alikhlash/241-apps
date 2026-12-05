import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { FundModule } from '../fund/fund.module.js'
import { BudgetExcelBuilder } from './application/services/budget-excel.builder.js'
import { BudgetLineValidatorService } from './application/services/budget-line-validator.service.js'
import { ApproveBudgetPlanUseCase } from './application/use-cases/approve-budget-plan/approve-budget-plan.use-case.js'
import { CreateBudgetPlanUseCase } from './application/use-cases/create-budget-plan/create-budget-plan.use-case.js'
import { ExportBudgetRealizationUseCase } from './application/use-cases/export-budget-realization/export-budget-realization.use-case.js'
import { GetBudgetPlanUseCase } from './application/use-cases/get-budget-plan/get-budget-plan.use-case.js'
import { GetBudgetRealizationUseCase } from './application/use-cases/get-budget-realization/get-budget-realization.use-case.js'
import { ListBudgetPlansUseCase } from './application/use-cases/list-budget-plans/list-budget-plans.use-case.js'
import { ReviseBudgetPlanUseCase } from './application/use-cases/revise-budget-plan/revise-budget-plan.use-case.js'
import { UpdateBudgetPlanUseCase } from './application/use-cases/update-budget-plan/update-budget-plan.use-case.js'
import { IBudgetCheckPort } from './domain/repositories/budget-check.port.js'
import { IBudgetPlanRepository } from './domain/repositories/budget-plan.repository.js'
import { IBudgetSummaryPort } from './domain/repositories/budget-summary.port.js'
import { PrismaBudgetCheckAdapter } from './infrastructure/persistence/prisma/prisma-budget-check.adapter.js'
import { PrismaBudgetPlanRepository } from './infrastructure/persistence/prisma/prisma-budget-plan.repository.js'
import { PrismaBudgetSummaryAdapter } from './infrastructure/persistence/prisma/prisma-budget-summary.adapter.js'
import { BudgetRealizationController } from './presentation/http/budget-realization.controller.js'
import { BudgetController } from './presentation/http/budget.controller.js'

@Module({
  imports: [FundModule],
  controllers: [BudgetController, BudgetRealizationController],
  providers: [
    { provide: IBudgetPlanRepository, useClass: PrismaBudgetPlanRepository },
    { provide: IBudgetCheckPort, useClass: PrismaBudgetCheckAdapter },
    { provide: IBudgetSummaryPort, useClass: PrismaBudgetSummaryAdapter },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    BudgetLineValidatorService,
    BudgetExcelBuilder,
    ListBudgetPlansUseCase,
    GetBudgetPlanUseCase,
    CreateBudgetPlanUseCase,
    UpdateBudgetPlanUseCase,
    ApproveBudgetPlanUseCase,
    ReviseBudgetPlanUseCase,
    GetBudgetRealizationUseCase,
    ExportBudgetRealizationUseCase,
  ],
  exports: [IBudgetCheckPort, IBudgetSummaryPort],
})
export class BudgetModule {}
