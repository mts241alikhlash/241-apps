import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { onlyWhereDeclared } from '@mts241alikhlash/nest-core/throttle'
import { LoggerModule } from 'nestjs-pino'
import { AppConfigModule } from '@mts241alikhlash/nest-core/config'
import { envSchema } from './core/config/env.validation.js'
import { PrismaService } from './core/database/prisma.service.js'
import { ServiceClientModule } from '@mts241alikhlash/nest-core/service-client'
import { RegionLookupModule } from './platform/region-lookup/region-lookup.module.js'
import { ReferenceLookupModule } from './platform/reference-lookup/reference-lookup.module.js'
import { PrismaModule } from './core/database/prisma.module.js'
import { StorageModule } from './core/storage/storage.module.js'
import { HttpExceptionFilter } from '@mts241alikhlash/nest-core/filters'
import { HealthModule } from '@mts241alikhlash/nest-core/health'
import { ResponseInterceptor } from '@mts241alikhlash/nest-core/interceptors'
import { pinoLoggerConfig } from '@mts241alikhlash/nest-core/logger'
import { AdmissionModule } from './admission/admission.module.js'
import { AdmissionInternalModule } from './admission/internal/admission-internal.module.js'
import { AuthModule } from '@mts241alikhlash/nest-core/auth'
import { IdentityModule } from '@mts241alikhlash/nest-core/identity'
import { PermissionModule } from '@mts241alikhlash/nest-core/access-control'
import { UserModule } from './platform/user/user.module.js'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { PermissionGuard } from '@mts241alikhlash/nest-core/access-control'

@Module({
  imports: [
    AppConfigModule.forRoot(envSchema),
    ServiceClientModule,
    ReferenceLookupModule,
    RegionLookupModule,
    PrismaModule,
    StorageModule,
    LoggerModule.forRoot(pinoLoggerConfig),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          name: 'default',
          ttl: configService.get<number>('THROTTLE_TTL', 60000),
          limit: configService.get<number>('THROTTLE_LIMIT', 500),
        },
        {
          name: 'auth',
          skipIf: onlyWhereDeclared('auth'),
          ttl: configService.get<number>('AUTH_THROTTLE_TTL', 60000),
          limit: configService.get<number>('AUTH_THROTTLE_LIMIT', 20),
        },
      ],
    }),
    HealthModule.forRoot(PrismaService),
    IdentityModule,
    AuthModule,
    PermissionModule,
    UserModule,
    AdmissionModule,
    AdmissionInternalModule,
  ],
  controllers: [],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
