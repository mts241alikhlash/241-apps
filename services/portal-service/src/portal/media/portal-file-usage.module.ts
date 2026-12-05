import { Global, Module } from '@nestjs/common'
import { IFileUsageChecker } from '../../platform/file/domain/interfaces/file-usage-checker.interface.js'
import { SchoolProfilePersistenceModule } from '../school-profile/school-profile-persistence.module.js'
import { PortalFileUsageChecker } from './infrastructure/portal-file-usage.checker.js'
import { MediaModule } from './media.module.js'

@Global()
@Module({
  imports: [MediaModule, SchoolProfilePersistenceModule],
  providers: [{ provide: IFileUsageChecker, useClass: PortalFileUsageChecker }],
  exports: [IFileUsageChecker],
})
export class PortalFileUsageModule {}
