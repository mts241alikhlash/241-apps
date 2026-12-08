import { Module } from '@nestjs/common'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeModule } from '@mts241alikhlash/nest-core/time'
import { CreateIncomingLetterUseCase } from './application/use-cases/create-incoming-letter/create-incoming-letter.use-case.js'
import { DeleteIncomingLetterUseCase } from './application/use-cases/delete-incoming-letter/delete-incoming-letter.use-case.js'
import { DownloadIncomingFileUseCase } from './application/use-cases/download-incoming-file/download-incoming-file.use-case.js'
import { GetIncomingLetterUseCase } from './application/use-cases/get-incoming-letter/get-incoming-letter.use-case.js'
import { ListIncomingLettersUseCase } from './application/use-cases/list-incoming-letters/list-incoming-letters.use-case.js'
import { UpdateIncomingLetterUseCase } from './application/use-cases/update-incoming-letter/update-incoming-letter.use-case.js'
import { UploadIncomingFileUseCase } from './application/use-cases/upload-incoming-file/upload-incoming-file.use-case.js'
import { IIncomingLetterRepository } from './domain/repositories/incoming-letter.repository.js'
import { PrismaIncomingLetterRepository } from './infrastructure/persistence/prisma-incoming-letter.repository.js'
import { IncomingLetterController } from './presentation/http/incoming-letter.controller.js'

@Module({
  imports: [AuditLogModule, SchoolTimeModule],
  controllers: [IncomingLetterController],
  providers: [
    {
      provide: IIncomingLetterRepository,
      useClass: PrismaIncomingLetterRepository,
    },
    ListIncomingLettersUseCase,
    GetIncomingLetterUseCase,
    CreateIncomingLetterUseCase,
    UpdateIncomingLetterUseCase,
    DeleteIncomingLetterUseCase,
    UploadIncomingFileUseCase,
    DownloadIncomingFileUseCase,
  ],
  exports: [IIncomingLetterRepository],
})
export class IncomingLetterModule {}
