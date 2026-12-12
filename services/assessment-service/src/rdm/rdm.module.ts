import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AssessmentModule } from '../assessment/assessment.module.js'
import { RdmConfig } from './application/rdm-config.js'
import { DownloadRdmWorkbookUseCase } from './application/use-cases/download-rdm-workbook.use-case.js'
import { FillRdmTemplateUseCase } from './application/use-cases/fill-rdm-template.use-case.js'
import { GetRdmAccountUseCase } from './application/use-cases/get-rdm-account.use-case.js'
import { GetRdmCandidatesUseCase } from './application/use-cases/get-rdm-candidates.use-case.js'
import { ImportRdmWorkbookUseCase } from './application/use-cases/import-rdm-workbook.use-case.js'
import { ListRdmPushStatusUseCase } from './application/use-cases/list-rdm-push-status.use-case.js'
import { PushRdmAllUseCase } from './application/use-cases/push-rdm-all.use-case.js'
import { PushRdmUseCase } from './application/use-cases/push-rdm.use-case.js'
import { ReplaceRdmSettingUseCase } from './application/use-cases/replace-rdm-setting.use-case.js'
import { SaveRdmAccountUseCase } from './application/use-cases/save-rdm-account.use-case.js'
import { IRdmAccountRepository } from './domain/rdm-account.repository.js'
import { RdmGateway } from './domain/rdm-gateway.js'
import { IRdmPushLock } from './domain/rdm-push-lock.js'
import { IRdmPushRepository } from './domain/rdm-push.repository.js'
import { IRdmImportRepository } from './domain/rdm-import.repository.js'
import { IRdmSettingRepository } from './domain/rdm-setting.js'
import { HttpRdmGateway } from './infrastructure/http-rdm-gateway.js'
import { PrismaRdmAccountRepository } from './infrastructure/prisma-rdm-account.repository.js'
import { PrismaRdmPushRepository } from './infrastructure/prisma-rdm-push.repository.js'
import { PrismaRdmImportRepository } from './infrastructure/prisma-rdm-import.repository.js'
import { PrismaRdmSettingRepository } from './infrastructure/prisma-rdm-setting.repository.js'
import { RdmCredentialCipher } from './infrastructure/rdm-credential-cipher.js'
import { PrismaRdmPushLock } from './infrastructure/rdm-push-lock.js'
import { RdmAccountController } from './presentation/http/rdm-account.controller.js'
import { RdmPushController } from './presentation/http/rdm-push.controller.js'
import { RdmSettingController } from './presentation/http/rdm-setting.controller.js'
import { RdmController } from './presentation/http/rdm.controller.js'

@Module({
  imports: [AssessmentModule],
  controllers: [
    RdmController,
    RdmSettingController,
    RdmAccountController,
    RdmPushController,
  ],
  providers: [
    {
      provide: IRdmSettingRepository,
      useClass: PrismaRdmSettingRepository,
    },
    {
      provide: IRdmImportRepository,
      useClass: PrismaRdmImportRepository,
    },
    {
      provide: RdmConfig,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const key = config.get<string>('RDM_CREDENTIAL_KEY')
        return new RdmConfig(
          config.get<string>('RDM_BASE_URL') ?? null,
          key ? new RdmCredentialCipher(key) : null,
        )
      },
    },
    {
      provide: IRdmAccountRepository,
      useClass: PrismaRdmAccountRepository,
    },
    {
      provide: RdmGateway,
      inject: [RdmConfig],
      useFactory: (config: RdmConfig) =>
        new HttpRdmGateway(config.baseUrl ?? ''),
    },
    { provide: IRdmPushRepository, useClass: PrismaRdmPushRepository },
    { provide: IRdmPushLock, useClass: PrismaRdmPushLock },
    GetRdmAccountUseCase,
    PushRdmUseCase,
    PushRdmAllUseCase,
    ListRdmPushStatusUseCase,
    SaveRdmAccountUseCase,
    ReplaceRdmSettingUseCase,
    GetRdmCandidatesUseCase,
    FillRdmTemplateUseCase,
    DownloadRdmWorkbookUseCase,
    ImportRdmWorkbookUseCase,
  ],
  exports: [IRdmSettingRepository],
})
export class RdmModule {}
