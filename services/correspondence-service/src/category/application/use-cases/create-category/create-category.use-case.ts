import { ConflictException, Injectable, Logger } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import type { LetterLayoutType } from '../../../../shared/domain/enums.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterCategoryRecord } from '../../../domain/entities/letter-category.entity.js'
import { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'

export interface CreateCategoryInput {
  actorId: string
  name: string
  code: string
  defaultLayout?: LetterLayoutType
  numberPattern?: string | null
  sequencePadding?: number
  description?: string | null
  isActive?: boolean
  sortOrder?: number
}

@Injectable()
export class CreateCategoryUseCase {
  private readonly logger = new Logger(CreateCategoryUseCase.name)

  constructor(
    private readonly categories: ILetterCategoryRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: CreateCategoryInput): Promise<LetterCategoryRecord> {
    const name = requireNonBlankText(input.name, 'Nama kategori')
    const code = requireNonBlankText(input.code, 'Kode kategori')

    const existing = await this.categories.findActiveByCode(code)
    if (existing) {
      throw new ConflictException(`Kode kategori "${code}" sudah digunakan`)
    }

    const created = await this.categories.create({
      name,
      code,
      defaultLayout: input.defaultLayout ?? 'FORMAL_LETTER',
      numberPattern: normalizeNullableText(input.numberPattern) ?? null,
      sequencePadding: input.sequencePadding ?? 3,
      description: normalizeNullableText(input.description) ?? null,
      isActive: input.isActive ?? true,
      sortOrder: input.sortOrder ?? 0,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-categories.create',
      resource: 'letter_category',
      resourceId: created.id,
      metadata: {
        name: created.name,
        code: created.code,
        defaultLayout: created.defaultLayout,
      },
    })

    return created
  }
}
