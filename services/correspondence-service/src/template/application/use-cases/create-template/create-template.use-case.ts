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
import { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'

export interface CreateTemplateInput {
  actorId: string
  categoryId: string
  name: string
  layoutType: LetterLayoutType
  entitySource?: TemplateEntitySource
  defaultSubject: string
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
export class CreateTemplateUseCase {
  private readonly logger = new Logger(CreateTemplateUseCase.name)

  constructor(
    private readonly templates: ILetterTemplateRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly sanitizer: HtmlSanitizerService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: CreateTemplateInput): Promise<LetterTemplateRecord> {
    const category = await this.categories.findById(input.categoryId)
    if (!category) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    const name = requireNonBlankText(input.name, 'Nama template')
    const defaultSubject = requireNonBlankText(
      input.defaultSubject,
      'Perihal default',
    )
    const defaultAttachmentLabel =
      input.defaultAttachmentLabel !== undefined
        ? requireNonBlankText(input.defaultAttachmentLabel, 'Label lampiran')
        : '-'

    const decreeSections =
      input.layoutType === 'DECREE'
        ? parseDecreeSections(input.decreeSections)
        : null

    const bodyHtml = this.sanitizer.sanitize(input.bodyHtml ?? '')
    const defaultRecipientHtml =
      input.defaultRecipientHtml === undefined ||
      input.defaultRecipientHtml === null
        ? null
        : this.sanitizer.sanitize(input.defaultRecipientHtml)
    const appendixHtml =
      input.appendixHtml === undefined || input.appendixHtml === null
        ? null
        : this.sanitizer.sanitize(input.appendixHtml)

    const created = await this.templates.create({
      categoryId: category.id,
      name,
      layoutType: input.layoutType,
      entitySource: input.entitySource ?? 'NONE',
      defaultSubject,
      defaultAttachmentLabel,
      showRecipientBlock: input.showRecipientBlock ?? true,
      defaultRecipientHtml,
      showBasmalah: input.showBasmalah ?? false,
      showHijriDate: input.showHijriDate ?? true,
      showClosingMotto: input.showClosingMotto ?? true,
      bodyHtml,
      decreeSections,
      hasAppendix: input.hasAppendix ?? false,
      appendixTitle: normalizeNullableText(input.appendixTitle) ?? null,
      appendixHtml,
      isActive: input.isActive ?? true,
      createdById: input.actorId,
      updatedById: input.actorId,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-templates.create',
      resource: 'letter_template',
      resourceId: created.id,
      metadata: {
        name: created.name,
        categoryId: created.categoryId,
        layoutType: created.layoutType,
      },
    })

    return created
  }
}
