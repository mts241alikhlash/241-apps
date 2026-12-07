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
import { CategoryModule } from './category/category.module.js'
import { DashboardModule } from './dashboard/dashboard.module.js'
import { DispositionModule } from './disposition/disposition.module.js'
import { IncomingLetterModule } from './incoming-letter/incoming-letter.module.js'
import { LookupModule } from './lookup/lookup.module.js'
import { OutgoingLetterModule } from './outgoing-letter/outgoing-letter.module.js'
import { SchoolProfileModule } from './platform/school-profile/school-profile.module.js'
import { SettingModule } from './setting/setting.module.js'
import { SignerModule } from './signer/signer.module.js'
import { TemplateModule } from './template/template.module.js'

@Module({
  imports: [
    AppConfigModule.forRoot(envSchema),
    ServiceClientModule,
    PrismaModule,
    StorageModule,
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
    SchoolProfileModule,
    SettingModule,
    SignerModule,
    CategoryModule,
    TemplateModule,
    OutgoingLetterModule,
    IncomingLetterModule,
    DispositionModule,
    LookupModule,
    DashboardModule,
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
