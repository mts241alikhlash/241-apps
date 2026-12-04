import { Module } from '@nestjs/common'
import { AccountModule } from '../account/account.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { FinanceExcelBuilder } from './application/services/finance-excel.builder.js'
import { ExportReportUseCase } from './application/use-cases/export-report/export-report.use-case.js'
import { GetActivityReportUseCase } from './application/use-cases/get-activity-report/get-activity-report.use-case.js'
import { GetBalanceSheetReportUseCase } from './application/use-cases/get-balance-sheet-report/get-balance-sheet-report.use-case.js'
import { GetCashFlowReportUseCase } from './application/use-cases/get-cash-flow-report/get-cash-flow-report.use-case.js'
import { GetCashbookReportUseCase } from './application/use-cases/get-cashbook-report/get-cashbook-report.use-case.js'
import { GetFundCashbookReportUseCase } from './application/use-cases/get-fund-cashbook-report/get-fund-cashbook-report.use-case.js'
import { GetGeneralLedgerReportUseCase } from './application/use-cases/get-general-ledger-report/get-general-ledger-report.use-case.js'
import { GetTrialBalanceReportUseCase } from './application/use-cases/get-trial-balance-report/get-trial-balance-report.use-case.js'
import { IReportQueryRepository } from './domain/repositories/report-query.repository.js'
import { PrismaReportQueryRepository } from './infrastructure/persistence/prisma/prisma-report-query.repository.js'
import { ReportCashController } from './presentation/http/report-cash.controller.js'
import { ReportExportController } from './presentation/http/report-export.controller.js'
import { ReportController } from './presentation/http/report.controller.js'

@Module({
  imports: [AccountModule, CashAccountModule, FundModule],
  controllers: [ReportCashController, ReportController, ReportExportController],
  providers: [
    { provide: IReportQueryRepository, useClass: PrismaReportQueryRepository },
    FinanceExcelBuilder,
    GetCashbookReportUseCase,
    GetFundCashbookReportUseCase,
    GetGeneralLedgerReportUseCase,
    GetTrialBalanceReportUseCase,
    GetActivityReportUseCase,
    GetBalanceSheetReportUseCase,
    GetCashFlowReportUseCase,
    ExportReportUseCase,
  ],
})
export class ReportModule {}
