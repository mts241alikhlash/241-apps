import { Module } from '@nestjs/common'
import { FileModule } from '../../platform/file/file.module.js'
import { MediaModule } from '../media/media.module.js'
import { SchoolProfilePublicController } from './presentation/school-profile-public.controller.js'
import { SchoolProfileController } from './presentation/school-profile.controller.js'
import { SchoolProfilePersistenceModule } from './school-profile-persistence.module.js'
import { DiscardSchoolProfileDraftUseCase } from './use-cases/discard-school-profile-draft.use-case.js'
import { GetAdminProfileMediaUseCase } from './use-cases/get-admin-profile-media.use-case.js'
import { GetAdminSchoolProfileUseCase } from './use-cases/get-admin-school-profile.use-case.js'
import { GetPublicSchoolProfileUseCase } from './use-cases/get-public-school-profile.use-case.js'
import { PublishSchoolProfileUseCase } from './use-cases/publish-school-profile.use-case.js'
import { SaveSchoolProfileDraftUseCase } from './use-cases/save-school-profile-draft.use-case.js'

@Module({
  imports: [SchoolProfilePersistenceModule, MediaModule, FileModule],
  controllers: [SchoolProfileController, SchoolProfilePublicController],
  providers: [
    GetPublicSchoolProfileUseCase,
    GetAdminSchoolProfileUseCase,
    SaveSchoolProfileDraftUseCase,
    PublishSchoolProfileUseCase,
    DiscardSchoolProfileDraftUseCase,
    GetAdminProfileMediaUseCase,
  ],
  exports: [SchoolProfilePersistenceModule],
})
export class SchoolProfileModule {}
