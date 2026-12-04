import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { CloseFiscalPeriodUseCase } from './application/use-cases/close-fiscal-period/close-fiscal-period.use-case.js'
import { ListFiscalPeriodsUseCase } from './application/use-cases/list-fiscal-periods/list-fiscal-periods.use-case.js'
import { ReopenFiscalPeriodUseCase } from './application/use-cases/reopen-fiscal-period/reopen-fiscal-period.use-case.js'
import { IFiscalPeriodRepository } from './domain/repositories/fiscal-period.repository.js'
import { PrismaFiscalPeriodRepository } from './infrastructure/persistence/prisma/prisma-fiscal-period.repository.js'
import { FiscalPeriodController } from './presentation/http/fiscal-period.controller.js'

@Module({
  controllers: [FiscalPeriodController],
  providers: [
    {
      provide: IFiscalPeriodRepository,
      useClass: PrismaFiscalPeriodRepository,
    },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListFiscalPeriodsUseCase,
    CloseFiscalPeriodUseCase,
    ReopenFiscalPeriodUseCase,
  ],
  exports: [IFiscalPeriodRepository],
})
export class FiscalPeriodModule {}
