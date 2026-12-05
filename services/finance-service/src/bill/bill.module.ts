import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { AccountModule } from '../account/account.module.js'
import { FeeConfigModule } from '../fee-config/fee-config.module.js'
import { FundModule } from '../fund/fund.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { AdmissionLookupModule } from '../platform/admission-lookup/admission-lookup.module.js'
import { StudentLookupModule } from '../platform/student-lookup/student-lookup.module.js'
import { BillIssuanceService } from './application/services/bill-issuance.service.js'
import { AdjustBillUseCase } from './application/use-cases/adjust-bill/adjust-bill.use-case.js'
import { BulkSppUseCase } from './application/use-cases/bulk-spp/bulk-spp.use-case.js'
import { GetBillUseCase } from './application/use-cases/get-bill/get-bill.use-case.js'
import { IssueBillUseCase } from './application/use-cases/issue-bill/issue-bill.use-case.js'
import { ListBillsUseCase } from './application/use-cases/list-bills/list-bills.use-case.js'
import { VoidBillUseCase } from './application/use-cases/void-bill/void-bill.use-case.js'
import { IBillReadPort } from './domain/repositories/bill-read.port.js'
import { IBillRepository } from './domain/repositories/bill.repository.js'
import { PrismaBillReadAdapter } from './infrastructure/persistence/prisma/prisma-bill-read.adapter.js'
import { PrismaBillRepository } from './infrastructure/persistence/prisma/prisma-bill.repository.js'
import { BillWorkflowController } from './presentation/http/bill-workflow.controller.js'
import { BillController } from './presentation/http/bill.controller.js'

@Module({
  imports: [
    LedgerModule,
    FeeConfigModule,
    AccountModule,
    FundModule,
    StudentLookupModule,
    AdmissionLookupModule,
  ],
  controllers: [BillController, BillWorkflowController],
  providers: [
    { provide: IBillRepository, useClass: PrismaBillRepository },
    { provide: IBillReadPort, useClass: PrismaBillReadAdapter },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    BillIssuanceService,
    ListBillsUseCase,
    GetBillUseCase,
    IssueBillUseCase,
    BulkSppUseCase,
    AdjustBillUseCase,
    VoidBillUseCase,
  ],
  exports: [IBillRepository, IBillReadPort],
})
export class BillModule {}
