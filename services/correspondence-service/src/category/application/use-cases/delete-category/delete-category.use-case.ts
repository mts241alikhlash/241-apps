import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILetterCategoryRepository } from '../../../domain/repositories/letter-category.repository.js'

@Injectable()
export class DeleteCategoryUseCase {
  private readonly logger = new Logger(DeleteCategoryUseCase.name)

  constructor(
    private readonly categories: ILetterCategoryRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.categories.findById(id)
    if (!existing) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    await this.categories.softDelete(existing.id)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: actorId,
      action: 'correspondence-categories.delete',
      resource: 'letter_category',
      resourceId: existing.id,
      metadata: {
        name: existing.name,
        code: existing.code,
      },
    })
  }
}
