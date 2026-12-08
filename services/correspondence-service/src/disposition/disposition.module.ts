import { Module } from '@nestjs/common'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeModule } from '@mts241alikhlash/nest-core/time'
import { IncomingLetterModule } from '../incoming-letter/incoming-letter.module.js'
import { HrDirectoryModule } from '../platform/hr-directory/hr-directory.module.js'
import { ProfileBatchModule } from '../platform/profile-batch/profile-batch.module.js'
import { CreateDispositionUseCase } from './application/use-cases/create-disposition/create-disposition.use-case.js'
import { DeleteDispositionUseCase } from './application/use-cases/delete-disposition/delete-disposition.use-case.js'
import { DownloadMyDispositionFileUseCase } from './application/use-cases/download-my-disposition-file/download-my-disposition-file.use-case.js'
import { GetMyDispositionUseCase } from './application/use-cases/get-my-disposition/get-my-disposition.use-case.js'
import { ListMyDispositionsUseCase } from './application/use-cases/list-my-dispositions/list-my-dispositions.use-case.js'
import { UpdateDispositionUseCase } from './application/use-cases/update-disposition/update-disposition.use-case.js'
import { UpdateMyDispositionUseCase } from './application/use-cases/update-my-disposition/update-my-disposition.use-case.js'
import { ILetterDispositionRepository } from './domain/repositories/letter-disposition.repository.js'
import { PrismaLetterDispositionRepository } from './infrastructure/persistence/prisma-letter-disposition.repository.js'
import { DispositionController } from './presentation/http/disposition.controller.js'
import { MyDispositionController } from './presentation/http/my-disposition.controller.js'

@Module({
  imports: [
    AuditLogModule,
    SchoolTimeModule,
    IncomingLetterModule,
    HrDirectoryModule,
    ProfileBatchModule,
  ],
  controllers: [DispositionController, MyDispositionController],
  providers: [
    {
      provide: ILetterDispositionRepository,
      useClass: PrismaLetterDispositionRepository,
    },
    CreateDispositionUseCase,
    UpdateDispositionUseCase,
    DeleteDispositionUseCase,
    ListMyDispositionsUseCase,
    GetMyDispositionUseCase,
    UpdateMyDispositionUseCase,
    DownloadMyDispositionFileUseCase,
  ],
  exports: [ILetterDispositionRepository],
})
export class DispositionModule {}
