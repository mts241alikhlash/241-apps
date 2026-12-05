import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { AccountModule } from '../account/account.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { IntegrationReferenceService } from './application/services/integration-reference.service.js'
import { ListAdmissionPaymentsUseCase } from './application/use-cases/list-admission-payments/list-admission-payments.use-case.js'
import { ListPayrollRunsUseCase } from './application/use-cases/list-payroll-runs/list-payroll-runs.use-case.js'
import { PostAdmissionPaymentsUseCase } from './application/use-cases/post-admission-payments/post-admission-payments.use-case.js'
import { PostPayrollRunUseCase } from './application/use-cases/post-payroll-run/post-payroll-run.use-case.js'
import { IIntegrationJournalRepository } from './domain/repositories/integration-journal.repository.js'
import { PrismaIntegrationJournalRepository } from './infrastructure/persistence/prisma/prisma-integration-journal.repository.js'
import { IntegrationController } from './presentation/http/integration.controller.js'

@Module({
  imports: [LedgerModule, AccountModule, CashAccountModule, FundModule],
  controllers: [IntegrationController],
  providers: [
    {
      provide: IIntegrationJournalRepository,
      useClass: PrismaIntegrationJournalRepository,
    },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    IntegrationReferenceService,
    ListAdmissionPaymentsUseCase,
    PostAdmissionPaymentsUseCase,
    ListPayrollRunsUseCase,
    PostPayrollRunUseCase,
  ],
})
export class IntegrationModule {}
