import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { formatHijriDate } from '../../../../shared/domain/hijri-date.policy.js'
import { resolveLetterYear } from '../../../../shared/domain/letter-number.policy.js'
import type {
  OutgoingLetterCaller,
  OutgoingLetterRecord,
} from '../../../domain/entities/outgoing-letter.entity.js'
import { hasSignDigitalPermission } from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

@Injectable()
export class DuplicateOutgoingLetterUseCase {
  private readonly logger = new Logger(DuplicateOutgoingLetterUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    id: string,
    caller: OutgoingLetterCaller,
  ): Promise<OutgoingLetterRecord> {
    const existing = await this.letters.findById(id)
    if (!existing) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }

    const category = await this.categories.findById(existing.categoryId)
    if (!category) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    const letterDate = this.schoolTime.today()
    const letterYear = resolveLetterYear(letterDate)
    const hijriDateText = formatHijriDate(letterDate)
    const canSignDigital = hasSignDigitalPermission(caller)

    const duplicated = await this.letters.create({
      categoryId: existing.categoryId,
      templateId: existing.templateId,
      mode: existing.mode === 'RESERVED_ONLY' ? 'COMPOSED' : existing.mode,
      layoutType: existing.layoutType,
      letterYear,
      letterDate,
      hijriDateText,
      city: existing.city,
      subject: existing.subject,
      recipientSummary: existing.recipientSummary,
      attachmentLabel: existing.attachmentLabel,
      showRecipientBlock: existing.showRecipientBlock,
      recipientHtml: existing.recipientHtml,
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
      signerId: existing.signerId,
      useDigitalSignature: canSignDigital
        ? existing.useDigitalSignature
        : false,
      useDigitalStamp: canSignDigital ? existing.useDigitalStamp : false,
      subjectEntityType: existing.subjectEntityType,
      subjectEntityId: existing.subjectEntityId,
      notes: existing.notes,
      createdById: caller.id,
      updatedById: caller.id,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: caller.id,
      action: 'correspondence-letters.duplicate',
      resource: 'outgoing_letter',
      resourceId: duplicated.id,
      metadata: {
        sourceId: existing.id,
      },
    })

    return duplicated
  }
}
