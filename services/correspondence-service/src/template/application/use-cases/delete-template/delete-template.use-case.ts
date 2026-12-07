import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'

@Injectable()
export class DeleteTemplateUseCase {
  private readonly logger = new Logger(DeleteTemplateUseCase.name)

  constructor(
    private readonly templates: ILetterTemplateRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.templates.findById(id)
    if (!existing) {
      throw new NotFoundException('Template surat tidak ditemukan')
    }

    await this.templates.softDelete(existing.id)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: actorId,
      action: 'correspondence-templates.delete',
      resource: 'letter_template',
      resourceId: existing.id,
      metadata: {
        name: existing.name,
        categoryId: existing.categoryId,
      },
    })
  }
}
