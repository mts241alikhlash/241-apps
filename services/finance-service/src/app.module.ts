import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'
import { ThrottlerModule } from '@nestjs/throttler'
import { LoggerModule } from 'nestjs-pino'
import {
  PermissionGuard,
  PermissionModule,
} from '@mts241alikhlash/nest-core/access-control'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { AuthModule, JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { AppCacheModule } from '@mts241alikhlash/nest-core/cache'
import { AppConfigModule } from '@mts241alikhlash/nest-core/config'
import { HttpExceptionFilter } from '@mts241alikhlash/nest-core/filters'
import { HealthModule } from '@mts241alikhlash/nest-core/health'
import { IdentityModule } from '@mts241alikhlash/nest-core/identity'
import { ResponseInterceptor } from '@mts241alikhlash/nest-core/interceptors'
import { pinoLoggerConfig } from '@mts241alikhlash/nest-core/logger'
import { ServiceClientModule } from '@mts241alikhlash/nest-core/service-client'
import { envSchema } from './core/config/env.validation.js'
import { PrismaModule } from './core/database/prisma.module.js'
import { PrismaService } from './core/database/prisma.service.js'
import { StorageModule } from './core/storage/storage.module.js'
import { UserThrottlerGuard } from './core/throttling/user-throttler.guard.js'
import { AcademicLookupModule } from './platform/academic-lookup/academic-lookup.module.js'
import { AdmissionLookupModule } from './platform/admission-lookup/admission-lookup.module.js'
import { AdmissionPaymentsModule } from './platform/admission-payments/admission-payments.module.js'
import { PayrollRunsModule } from './platform/payroll-runs/payroll-runs.module.js'
import { SchoolProfileModule } from './platform/school-profile/school-profile.module.js'
import { StudentLookupModule } from './platform/student-lookup/student-lookup.module.js'
import { FiscalPeriodModule } from './fiscal-period/fiscal-period.module.js'
import { LedgerModule } from './ledger/ledger.module.js'
import { AccountModule } from './account/account.module.js'
import { CashAccountModule } from './cash-account/cash-account.module.js'
import { FundModule } from './fund/fund.module.js'
import { JournalModule } from './journal/journal.module.js'
import { CashTransactionModule } from './cash-transaction/cash-transaction.module.js'
import { TransferModule } from './transfer/transfer.module.js'
import { ReferenceProxyModule } from './reference-proxy/reference-proxy.module.js'
import { DashboardModule } from './dashboard/dashboard.module.js'
import { ReportModule } from './report/report.module.js'
import { FeeConfigModule } from './fee-config/fee-config.module.js'
import { BillModule } from './bill/bill.module.js'
import { MeFinanceModule } from './me-finance/me-finance.module.js'
import { PaymentModule } from './payment/payment.module.js'
import { TransferConfirmationModule } from './transfer-confirmation/transfer-confirmation.module.js'
import { CashierDepositModule } from './cashier-deposit/cashier-deposit.module.js'
import { SavingsModule } from './savings/savings.module.js'
import { IntegrationModule } from './integration/integration.module.js'
import { BudgetModule } from './budget/budget.module.js'

@Module({
  imports: [
    AppConfigModule.forRoot(envSchema),
    ServiceClientModule,
    PrismaModule,
    StorageModule,
    SchoolProfileModule,
    AcademicLookupModule,
    StudentLookupModule,
    AdmissionLookupModule,
    AdmissionPaymentsModule,
    PayrollRunsModule,
    LedgerModule,
    FiscalPeriodModule,
    AccountModule,
    CashAccountModule,
    FundModule,
    JournalModule,
    CashTransactionModule,
    TransferModule,
    ReferenceProxyModule,
    DashboardModule,
    ReportModule,
    FeeConfigModule,
    BillModule,
    PaymentModule,
    TransferConfirmationModule,
    CashierDepositModule,
    SavingsModule,
    MeFinanceModule,
    IntegrationModule,
    BudgetModule,
    LoggerModule.forRoot(pinoLoggerConfig),
    ScheduleModule.forRoot(),
    AppCacheModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          name: 'default',
          ttl: configService.get<number>('THROTTLE_TTL', 60000),
          limit: configService.get<number>('THROTTLE_LIMIT', 500),
        },
      ],
    }),
    HealthModule.forRoot(PrismaService),
    IdentityModule,
    AuthModule,
    PermissionModule,
    AuditLogModule,
  ],
  controllers: [],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: UserThrottlerGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
