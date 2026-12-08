import { Injectable } from '@nestjs/common'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { LetterCategoryWithSequenceRecord } from '../../../domain/entities/letter-category.entity.js'
import { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'

export interface ListCategoriesInput {
  year?: number
  includeInactive?: boolean
}

@Injectable()
export class ListCategoriesUseCase {
  constructor(
    private readonly categories: ILetterCategoryRepository,
    private readonly schoolTime: SchoolTimeService,
  ) {}

  execute(
    input?: ListCategoriesInput,
  ): Promise<LetterCategoryWithSequenceRecord[]> {
    const year = input?.year ?? this.schoolTime.yearMonth().year
    return this.categories.findAll(year, input?.includeInactive ?? false)
  }
}
