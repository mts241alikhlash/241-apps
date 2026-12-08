import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import type { LetterLayoutType } from '../../../../shared/domain/enums.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterCategoryRecord } from '../../../domain/entities/letter-category.entity.js'
import {
  ILetterCategoryRepository,
  type UpdateLetterCategoryRepoInput,
} from '../../../domain/repositories/letter-category.repository.js'

export interface UpdateCategoryInput {
  id: string
  actorId: string
  name?: string
  code?: string
  defaultLayout?: LetterLayoutType
  numberPattern?: string | null
  sequencePadding?: number
  description?: string | null
  isActive?: boolean
  sortOrder?: number
}

@Injectable()
export class UpdateCategoryUseCase {
  private readonly logger = new Logger(UpdateCategoryUseCase.name)

  constructor(
    private readonly categories: ILetterCategoryRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: UpdateCategoryInput): Promise<LetterCategoryRecord> {
    const existing = await this.categories.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    const nextCode =
      input.code !== undefined
        ? requireNonBlankText(input.code, 'Kode kategori')
        : undefined
    if (nextCode !== undefined && nextCode !== existing.code) {
      const conflict = await this.categories.findActiveByCode(nextCode)
      if (conflict && conflict.id !== existing.id) {
        throw new ConflictException(
          `Kode kategori "${nextCode}" sudah digunakan`,
        )
      }
    }

    const repoInput: UpdateLetterCategoryRepoInput = {
      ...(input.name !== undefined && {
        name: requireNonBlankText(input.name, 'Nama kategori'),
      }),
      ...(nextCode !== undefined && { code: nextCode }),
      ...(input.defaultLayout !== undefined && {
        defaultLayout: input.defaultLayout,
      }),
      ...(input.numberPattern !== undefined && {
        numberPattern: normalizeNullableText(input.numberPattern),
      }),
      ...(input.sequencePadding !== undefined && {
        sequencePadding: input.sequencePadding,
      }),
      ...(input.description !== undefined && {
        description: normalizeNullableText(input.description),
      }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
    }

    const updated = await this.categories.update(existing.id, repoInput)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-categories.update',
      resource: 'letter_category',
      resourceId: updated.id,
      metadata: {
        name: updated.name,
        code: updated.code,
        isActive: updated.isActive,
      },
    })

    return updated
  }
}
