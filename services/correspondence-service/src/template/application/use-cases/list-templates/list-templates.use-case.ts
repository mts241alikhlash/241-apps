import { Injectable } from '@nestjs/common'
import type { LetterLayoutType } from '../../../../shared/domain/enums.js'
import { normalizeNullableText } from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'

export interface ListTemplatesInput {
  categoryId?: string
  layoutType?: LetterLayoutType
  includeInactive?: boolean
  search?: string
}

@Injectable()
export class ListTemplatesUseCase {
  constructor(private readonly templates: ILetterTemplateRepository) {}

  execute(input?: ListTemplatesInput): Promise<LetterTemplateRecord[]> {
    return this.templates.findAll({
      categoryId: input?.categoryId,
      layoutType: input?.layoutType,
      includeInactive: input?.includeInactive ?? false,
      search: normalizeNullableText(input?.search) ?? undefined,
    })
  }
}
