import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import type { CategorySequenceRecord } from '../../../domain/entities/letter-category.entity.js'
import { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'

export interface SetCategorySequenceInput {
  categoryId: string
  actorId: string
  year?: number
  lastNumber: number
}

@Injectable()
export class SetCategorySequenceUseCase {
  private readonly logger = new Logger(SetCategorySequenceUseCase.name)

  constructor(
    private readonly categories: ILetterCategoryRepository,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: SetCategorySequenceInput,
  ): Promise<CategorySequenceRecord> {
    const existing = await this.categories.findById(input.categoryId)
    if (!existing) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    const year = input.year ?? this.schoolTime.yearMonth().year
    const maxUsedSequence = await this.categories.findMaxUsedSequence(
      existing.id,
      year,
    )
    if (input.lastNumber < maxUsedSequence) {
      throw new ConflictException(
        `Nomor urut (${input.lastNumber}) tidak boleh lebih kecil dari nomor terpakai tertinggi (${maxUsedSequence})`,
      )
    }

    const lastNumber = await this.categories.setSequenceOffset(
      existing.id,
      year,
      input.lastNumber,
    )

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-categories.set-sequence',
      resource: 'letter_sequence_counter',
      resourceId: existing.id,
      metadata: {
        categoryCode: existing.code,
        year,
        lastNumber,
      },
    })

    return {
      categoryId: existing.id,
      year,
      lastNumber,
    }
  }
}
