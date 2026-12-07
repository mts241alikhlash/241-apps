import { Module } from '@nestjs/common'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import { CategoryModule } from '../category/category.module.js'
import { CreateTemplateUseCase } from './application/use-cases/create-template/create-template.use-case.js'
import { DeleteTemplateUseCase } from './application/use-cases/delete-template/delete-template.use-case.js'
import { DuplicateTemplateUseCase } from './application/use-cases/duplicate-template/duplicate-template.use-case.js'
import { GetTemplateUseCase } from './application/use-cases/get-template/get-template.use-case.js'
import { ListTemplatesUseCase } from './application/use-cases/list-templates/list-templates.use-case.js'
import { UpdateTemplateUseCase } from './application/use-cases/update-template/update-template.use-case.js'
import { ILetterTemplateRepository } from './domain/repositories/letter-template.repository.js'
import { PrismaLetterTemplateRepository } from './infrastructure/persistence/prisma-letter-template.repository.js'
import { TemplateController } from './presentation/http/template.controller.js'

@Module({
  imports: [AuditLogModule, CategoryModule],
  controllers: [TemplateController],
  providers: [
    HtmlSanitizerService,
    {
      provide: ILetterTemplateRepository,
      useClass: PrismaLetterTemplateRepository,
    },
    ListTemplatesUseCase,
    GetTemplateUseCase,
    CreateTemplateUseCase,
    UpdateTemplateUseCase,
    DeleteTemplateUseCase,
    DuplicateTemplateUseCase,
  ],
  exports: [ILetterTemplateRepository],
})
export class TemplateModule {}
