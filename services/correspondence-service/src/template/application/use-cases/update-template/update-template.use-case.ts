import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  type DecreeSections,
  parseDecreeSections,
} from '../../../../shared/domain/decree-sections.policy.js'
import type {
  LetterLayoutType,
  TemplateEntitySource,
} from '../../../../shared/domain/enums.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import {
  ILetterTemplateRepository,
  type UpdateLetterTemplateRepoInput,
} from '../../../domain/repositories/letter-template.repository.js'

export interface UpdateTemplateInput {
  id: string
  actorId: string
  categoryId?: string
  name?: string
  layoutType?: LetterLayoutType
  entitySource?: TemplateEntitySource
  defaultSubject?: string
  defaultAttachmentLabel?: string
  showRecipientBlock?: boolean
  defaultRecipientHtml?: string | null
  showBasmalah?: boolean
  showHijriDate?: boolean
  showClosingMotto?: boolean
  bodyHtml?: string
  decreeSections?: DecreeSections | null
  hasAppendix?: boolean
  appendixTitle?: string | null
  appendixHtml?: string | null
  isActive?: boolean
}

@Injectable()
export class UpdateTemplateUseCase {
  private readonly logger = new Logger(UpdateTemplateUseCase.name)

  constructor(
    private readonly templates: ILetterTemplateRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly sanitizer: HtmlSanitizerService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: UpdateTemplateInput): Promise<LetterTemplateRecord> {
    const existing = await this.templates.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Template surat tidak ditemukan')
    }

    if (input.categoryId !== undefined) {
      const category = await this.categories.findById(input.categoryId)
      if (!category) {
        throw new NotFoundException('Kategori surat tidak ditemukan')
      }
    }

    const effectiveLayoutType = input.layoutType ?? existing.layoutType
    let nextDecreeSections: DecreeSections | null | undefined
    if (effectiveLayoutType === 'DECREE') {
      if (input.decreeSections !== undefined || input.layoutType === 'DECREE') {
        const candidate =
          input.decreeSections !== undefined
            ? input.decreeSections
            : existing.decreeSections
        nextDecreeSections = parseDecreeSections(candidate)
      }
    } else if (
      input.layoutType === 'FORMAL_LETTER' ||
      input.decreeSections !== undefined
    ) {
      nextDecreeSections = null
    }

    const repoInput: UpdateLetterTemplateRepoInput = {
      updatedById: input.actorId,
      ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
      ...(input.name !== undefined && {
        name: requireNonBlankText(input.name, 'Nama template'),
      }),
      ...(input.layoutType !== undefined && { layoutType: input.layoutType }),
      ...(input.entitySource !== undefined && {
        entitySource: input.entitySource,
      }),
      ...(input.defaultSubject !== undefined && {
        defaultSubject: requireNonBlankText(
          input.defaultSubject,
          'Perihal default',
        ),
      }),
      ...(input.defaultAttachmentLabel !== undefined && {
        defaultAttachmentLabel: requireNonBlankText(
          input.defaultAttachmentLabel,
          'Label lampiran',
        ),
      }),
      ...(input.showRecipientBlock !== undefined && {
        showRecipientBlock: input.showRecipientBlock,
      }),
      ...(input.defaultRecipientHtml !== undefined && {
        defaultRecipientHtml:
          input.defaultRecipientHtml === null
            ? null
            : this.sanitizer.sanitize(input.defaultRecipientHtml),
      }),
      ...(input.showBasmalah !== undefined && {
        showBasmalah: input.showBasmalah,
      }),
      ...(input.showHijriDate !== undefined && {
        showHijriDate: input.showHijriDate,
      }),
      ...(input.showClosingMotto !== undefined && {
        showClosingMotto: input.showClosingMotto,
      }),
      ...(input.bodyHtml !== undefined && {
        bodyHtml: this.sanitizer.sanitize(input.bodyHtml),
      }),
      ...(nextDecreeSections !== undefined && {
        decreeSections: nextDecreeSections,
      }),
      ...(input.hasAppendix !== undefined && {
        hasAppendix: input.hasAppendix,
      }),
      ...(input.appendixTitle !== undefined && {
        appendixTitle: normalizeNullableText(input.appendixTitle),
      }),
      ...(input.appendixHtml !== undefined && {
        appendixHtml:
          input.appendixHtml === null
            ? null
            : this.sanitizer.sanitize(input.appendixHtml),
      }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    }

    const updated = await this.templates.update(existing.id, repoInput)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-templates.update',
      resource: 'letter_template',
      resourceId: updated.id,
      metadata: {
        name: updated.name,
        categoryId: updated.categoryId,
        layoutType: updated.layoutType,
        isActive: updated.isActive,
      },
    })

    return updated
  }
}
