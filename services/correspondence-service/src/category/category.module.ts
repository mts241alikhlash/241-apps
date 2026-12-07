import { Module } from '@nestjs/common'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeModule } from '@mts241alikhlash/nest-core/time'
import { AllocateLetterSequenceUseCase } from './application/use-cases/allocate-letter-sequence/allocate-letter-sequence.use-case.js'
import { CreateCategoryUseCase } from './application/use-cases/create-category/create-category.use-case.js'
import { DeleteCategoryUseCase } from './application/use-cases/delete-category/delete-category.use-case.js'
import { ListCategoriesUseCase } from './application/use-cases/list-categories/list-categories.use-case.js'
import { SetCategorySequenceUseCase } from './application/use-cases/set-category-sequence/set-category-sequence.use-case.js'
import { UpdateCategoryUseCase } from './application/use-cases/update-category/update-category.use-case.js'
import { ILetterCategoryRepository } from './domain/repositories/letter-category.repository.js'
import { PrismaLetterCategoryRepository } from './infrastructure/persistence/prisma-letter-category.repository.js'
import { CategoryController } from './presentation/http/category.controller.js'

@Module({
  imports: [AuditLogModule, SchoolTimeModule],
  controllers: [CategoryController],
  providers: [
    {
      provide: ILetterCategoryRepository,
      useClass: PrismaLetterCategoryRepository,
    },
    ListCategoriesUseCase,
    CreateCategoryUseCase,
    UpdateCategoryUseCase,
    DeleteCategoryUseCase,
    SetCategorySequenceUseCase,
    AllocateLetterSequenceUseCase,
  ],
  exports: [ILetterCategoryRepository, AllocateLetterSequenceUseCase],
})
export class CategoryModule {}
