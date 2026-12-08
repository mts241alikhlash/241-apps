import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'

const DUPLICATE_SUFFIX = ' (Salinan)'
const MAX_NAME_LENGTH = 150

@Injectable()
export class DuplicateTemplateUseCase {
  private readonly logger = new Logger(DuplicateTemplateUseCase.name)

  constructor(
    private readonly templates: ILetterTemplateRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(id: string, actorId: string): Promise<LetterTemplateRecord> {
    const existing = await this.templates.findById(id)
    if (!existing) {
      throw new NotFoundException('Template surat tidak ditemukan')
    }

    const category = await this.categories.findById(existing.categoryId)
    if (!category) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    const maxBaseLength = MAX_NAME_LENGTH - DUPLICATE_SUFFIX.length
    const copyName = `${existing.name.slice(0, maxBaseLength).trimEnd()}${DUPLICATE_SUFFIX}`

    const created = await this.templates.create({
      categoryId: existing.categoryId,
      name: copyName,
      layoutType: existing.layoutType,
      entitySource: existing.entitySource,
      defaultSubject: existing.defaultSubject,
      defaultAttachmentLabel: existing.defaultAttachmentLabel,
      showRecipientBlock: existing.showRecipientBlock,
      defaultRecipientHtml: existing.defaultRecipientHtml,
      showBasmalah: existing.showBasmalah,
      showHijriDate: existing.showHijriDate,
      showClosingMotto: existing.showClosingMotto,
      bodyHtml: existing.bodyHtml,
      decreeSections: existing.decreeSections
        ? {
            ...existing.decreeSections,
            considering: [...existing.decreeSections.considering],
            recalling: [...existing.decreeSections.recalling],
            noticing: [...existing.decreeSections.noticing],
            decisions: existing.decreeSections.decisions.map((decision) => ({
              ...decision,
            })),
            copies: [...existing.decreeSections.copies],
          }
        : null,
      hasAppendix: existing.hasAppendix,
      appendixTitle: existing.appendixTitle,
      appendixHtml: existing.appendixHtml,
      isActive: existing.isActive,
      createdById: actorId,
      updatedById: actorId,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: actorId,
      action: 'correspondence-templates.duplicate',
      resource: 'letter_template',
      resourceId: created.id,
      metadata: {
        sourceId: existing.id,
        name: created.name,
      },
    })

    return created
  }
}
