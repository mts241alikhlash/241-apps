import { Module } from '@nestjs/common'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolProfileModule } from '../platform/school-profile/school-profile.module.js'
import { DownloadSettingAssetUseCase } from './application/use-cases/download-setting-asset/download-setting-asset.use-case.js'
import { GetSettingUseCase } from './application/use-cases/get-setting/get-setting.use-case.js'
import { UpdateSettingUseCase } from './application/use-cases/update-setting/update-setting.use-case.js'
import { UploadSettingAssetUseCase } from './application/use-cases/upload-setting-asset/upload-setting-asset.use-case.js'
import { ICorrespondenceSettingRepository } from './domain/repositories/correspondence-setting.repository.js'
import { PrismaCorrespondenceSettingRepository } from './infrastructure/persistence/prisma-correspondence-setting.repository.js'
import { SettingController } from './presentation/http/setting.controller.js'

@Module({
  imports: [AuditLogModule, SchoolProfileModule],
  controllers: [SettingController],
  providers: [
    {
      provide: ICorrespondenceSettingRepository,
      useClass: PrismaCorrespondenceSettingRepository,
    },
    GetSettingUseCase,
    UpdateSettingUseCase,
    UploadSettingAssetUseCase,
    DownloadSettingAssetUseCase,
  ],
  exports: [ICorrespondenceSettingRepository],
})
export class SettingModule {}
