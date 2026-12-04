import { Module } from '@nestjs/common'
import { AccountModule } from '../account/account.module.js'
import { BillModule } from '../bill/bill.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { PaymentModule } from '../payment/payment.module.js'
import { AdmissionLookupModule } from '../platform/admission-lookup/admission-lookup.module.js'
import { StudentLookupModule } from '../platform/student-lookup/student-lookup.module.js'
import { SavingsModule } from '../savings/savings.module.js'
import { FinanceExcelBuilder } from './application/services/finance-excel.builder.js'
import { PayerDirectoryService } from './application/services/payer-directory.service.js'
import { ExportReportUseCase } from './application/use-cases/export-report/export-report.use-case.js'
import { GetActivityReportUseCase } from './application/use-cases/get-activity-report/get-activity-report.use-case.js'
import { GetArrearsReportUseCase } from './application/use-cases/get-arrears-report/get-arrears-report.use-case.js'
import { GetBalanceSheetReportUseCase } from './application/use-cases/get-balance-sheet-report/get-balance-sheet-report.use-case.js'
import { GetCashFlowReportUseCase } from './application/use-cases/get-cash-flow-report/get-cash-flow-report.use-case.js'
import { GetCashbookReportUseCase } from './application/use-cases/get-cashbook-report/get-cashbook-report.use-case.js'
import { GetFundCashbookReportUseCase } from './application/use-cases/get-fund-cashbook-report/get-fund-cashbook-report.use-case.js'
import { GetGeneralLedgerReportUseCase } from './application/use-cases/get-general-ledger-report/get-general-ledger-report.use-case.js'
import { GetSavingsCardReportUseCase } from './application/use-cases/get-savings-card-report/get-savings-card-report.use-case.js'
import { GetSavingsRecapReportUseCase } from './application/use-cases/get-savings-recap-report/get-savings-recap-report.use-case.js'
import { GetStudentBillsReportUseCase } from './application/use-cases/get-student-bills-report/get-student-bills-report.use-case.js'
import { GetTrialBalanceReportUseCase } from './application/use-cases/get-trial-balance-report/get-trial-balance-report.use-case.js'
import { IReportQueryRepository } from './domain/repositories/report-query.repository.js'
import { PrismaReportQueryRepository } from './infrastructure/persistence/prisma/prisma-report-query.repository.js'
import { ReportBillingSavingsController } from './presentation/http/report-billing-savings.controller.js'
import { ReportCashController } from './presentation/http/report-cash.controller.js'
import { ReportExportController } from './presentation/http/report-export.controller.js'
import { ReportController } from './presentation/http/report.controller.js'

@Module({
  imports: [
    AccountModule,
    CashAccountModule,
    FundModule,
    BillModule,
    PaymentModule,
    SavingsModule,
    StudentLookupModule,
    AdmissionLookupModule,
  ],
  controllers: [
    ReportCashController,
    ReportController,
    ReportBillingSavingsController,
    ReportExportController,
  ],
  providers: [
    { provide: IReportQueryRepository, useClass: PrismaReportQueryRepository },
    FinanceExcelBuilder,
    PayerDirectoryService,
    GetCashbookReportUseCase,
    GetFundCashbookReportUseCase,
    GetGeneralLedgerReportUseCase,
    GetTrialBalanceReportUseCase,
    GetActivityReportUseCase,
    GetBalanceSheetReportUseCase,
    GetCashFlowReportUseCase,
    GetArrearsReportUseCase,
    GetStudentBillsReportUseCase,
    GetSavingsRecapReportUseCase,
    GetSavingsCardReportUseCase,
    ExportReportUseCase,
  ],
})
export class ReportModule {}
