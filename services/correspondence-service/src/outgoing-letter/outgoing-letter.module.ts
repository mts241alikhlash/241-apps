import { Module } from '@nestjs/common'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import { SchoolTimeModule } from '@mts241alikhlash/nest-core/time'
import { CategoryModule } from '../category/category.module.js'
import { SettingModule } from '../setting/setting.module.js'
import { SignerModule } from '../signer/signer.module.js'
import { TemplateModule } from '../template/template.module.js'
import { CreateOutgoingLetterUseCase } from './application/use-cases/create-outgoing-letter/create-outgoing-letter.use-case.js'
import { DeleteOutgoingLetterUseCase } from './application/use-cases/delete-outgoing-letter/delete-outgoing-letter.use-case.js'
import { DownloadOutgoingArchiveFileUseCase } from './application/use-cases/download-outgoing-archive-file/download-outgoing-archive-file.use-case.js'
import { DownloadOutgoingSnapshotAssetUseCase } from './application/use-cases/download-outgoing-snapshot-asset/download-outgoing-snapshot-asset.use-case.js'
import { DuplicateOutgoingLetterUseCase } from './application/use-cases/duplicate-outgoing-letter/duplicate-outgoing-letter.use-case.js'
import { GetOutgoingLetterUseCase } from './application/use-cases/get-outgoing-letter/get-outgoing-letter.use-case.js'
import { IssueOutgoingLetterUseCase } from './application/use-cases/issue-outgoing-letter/issue-outgoing-letter.use-case.js'
import { ListOutgoingLettersUseCase } from './application/use-cases/list-outgoing-letters/list-outgoing-letters.use-case.js'
import { ReserveOutgoingLetterUseCase } from './application/use-cases/reserve-outgoing-letter/reserve-outgoing-letter.use-case.js'
import { UpdateOutgoingLetterUseCase } from './application/use-cases/update-outgoing-letter/update-outgoing-letter.use-case.js'
import { UploadOutgoingArchiveFileUseCase } from './application/use-cases/upload-outgoing-archive-file/upload-outgoing-archive-file.use-case.js'
import { VoidOutgoingLetterUseCase } from './application/use-cases/void-outgoing-letter/void-outgoing-letter.use-case.js'
import { IOutgoingLetterRepository } from './domain/repositories/outgoing-letter.repository.js'
import { PrismaOutgoingLetterRepository } from './infrastructure/persistence/prisma-outgoing-letter.repository.js'
import { OutgoingLetterFilesController } from './presentation/http/outgoing-letter-files.controller.js'
import { OutgoingLetterController } from './presentation/http/outgoing-letter.controller.js'

@Module({
  imports: [
    AuditLogModule,
    SchoolTimeModule,
    SettingModule,
    SignerModule,
    CategoryModule,
    TemplateModule,
  ],
  controllers: [OutgoingLetterController, OutgoingLetterFilesController],
  providers: [
    HtmlSanitizerService,
    {
      provide: IOutgoingLetterRepository,
      useClass: PrismaOutgoingLetterRepository,
    },
    ListOutgoingLettersUseCase,
    GetOutgoingLetterUseCase,
    CreateOutgoingLetterUseCase,
    ReserveOutgoingLetterUseCase,
    UpdateOutgoingLetterUseCase,
    IssueOutgoingLetterUseCase,
    VoidOutgoingLetterUseCase,
    DuplicateOutgoingLetterUseCase,
    DeleteOutgoingLetterUseCase,
    UploadOutgoingArchiveFileUseCase,
    DownloadOutgoingArchiveFileUseCase,
    DownloadOutgoingSnapshotAssetUseCase,
  ],
  exports: [IOutgoingLetterRepository],
})
export class OutgoingLetterModule {}
