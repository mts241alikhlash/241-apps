import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  type DecreeSections,
  parseDecreeSections,
} from '../../../../shared/domain/decree-sections.policy.js'
import type {
  LetterLayoutType,
  OutgoingLetterMode,
} from '../../../../shared/domain/enums.js'
import { formatHijriDate } from '../../../../shared/domain/hijri-date.policy.js'
import { resolveLetterYear } from '../../../../shared/domain/letter-number.policy.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import { ILetterTemplateRepository } from '../../../../template/domain/repositories/letter-template.repository.js'
import type {
  OutgoingLetterCaller,
  OutgoingLetterRecord,
} from '../../../domain/entities/outgoing-letter.entity.js'
import {
  assertOutgoingLetterEditable,
  assertSignDigitalAllowed,
  parseOutgoingLetterDate,
} from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import {
  IOutgoingLetterRepository,
  type UpdateOutgoingLetterRepoInput,
} from '../../../domain/repositories/outgoing-letter.repository.js'

export interface UpdateOutgoingLetterInput {
  id: string
  caller: OutgoingLetterCaller
  categoryId?: string
  templateId?: string | null
  mode?: OutgoingLetterMode
  layoutType?: LetterLayoutType
  letterDate?: string
  hijriDateText?: string | null
  city?: string
  subject?: string
  recipientSummary?: string | null
  attachmentLabel?: string
  showRecipientBlock?: boolean
  recipientHtml?: string | null
  showBasmalah?: boolean
  showHijriDate?: boolean
  showClosingMotto?: boolean
  bodyHtml?: string | null
  decreeSections?: DecreeSections | null
  hasAppendix?: boolean
  appendixTitle?: string | null
  appendixHtml?: string | null
  signerId?: string | null
  useDigitalSignature?: boolean
  useDigitalStamp?: boolean
  subjectEntityType?: string | null
  subjectEntityId?: string | null
  notes?: string | null
}

@Injectable()
export class UpdateOutgoingLetterUseCase {
  private readonly logger = new Logger(UpdateOutgoingLetterUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly templates: ILetterTemplateRepository,
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly sanitizer: HtmlSanitizerService,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UpdateOutgoingLetterInput,
  ): Promise<OutgoingLetterRecord> {
    const existing = await this.letters.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }

    assertOutgoingLetterEditable(existing.status)
    assertSignDigitalAllowed(
      input.caller,
      input.useDigitalSignature,
      input.useDigitalStamp,
    )

    if (input.mode === 'RESERVED_ONLY' && existing.mode !== 'RESERVED_ONLY') {
      throw new BadRequestException(
        'Mode surat tidak dapat diubah menjadi reservasi nomor',
      )
    }

    if (
      input.categoryId !== undefined &&
      input.categoryId !== existing.categoryId
    ) {
      if (existing.status === 'RESERVED') {
        throw new ConflictException(
          'Kategori surat bernomor reservasi tidak dapat diubah',
        )
      }
      const category = await this.categories.findById(input.categoryId)
      if (!category) {
        throw new NotFoundException('Kategori surat tidak ditemukan')
      }
      if (!category.isActive) {
        throw new BadRequestException('Kategori surat tidak aktif')
      }
    }

    if (input.templateId !== undefined && input.templateId !== null) {
      const template = await this.templates.findById(input.templateId)
      if (!template) {
        throw new NotFoundException('Template surat tidak ditemukan')
      }
    }

    if (input.signerId !== undefined && input.signerId !== null) {
      const signer = await this.signers.findById(input.signerId)
      if (!signer) {
        throw new NotFoundException('Penandatangan tidak ditemukan')
      }
      if (!signer.isActive) {
        throw new BadRequestException('Penandatangan tidak aktif')
      }
    }

    let nextLetterDate: Date | undefined
    let nextLetterYear: number | undefined
    let nextHijriDateText: string | null | undefined

    if (input.letterDate !== undefined) {
      nextLetterDate = this.schoolTime.today(
        parseOutgoingLetterDate(input.letterDate),
      )
      nextLetterYear = resolveLetterYear(nextLetterDate)
      if (
        existing.status === 'RESERVED' &&
        nextLetterYear !== existing.letterYear
      ) {
        throw new ConflictException(
          'Tahun surat bernomor reservasi tidak dapat diubah',
        )
      }
      if (
        input.hijriDateText === undefined &&
        nextLetterDate.getTime() !== existing.letterDate.getTime()
      ) {
        nextHijriDateText = formatHijriDate(nextLetterDate)
      }
    }

    if (input.hijriDateText !== undefined) {
      nextHijriDateText = normalizeNullableText(input.hijriDateText)
    }

    const repoInput: UpdateOutgoingLetterRepoInput = {
      updatedById: input.caller.id,
      ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
      ...(input.templateId !== undefined && { templateId: input.templateId }),
      ...(input.mode !== undefined && { mode: input.mode }),
      ...(input.layoutType !== undefined && { layoutType: input.layoutType }),
      ...(nextLetterDate !== undefined && { letterDate: nextLetterDate }),
      ...(nextLetterYear !== undefined && { letterYear: nextLetterYear }),
      ...(nextHijriDateText !== undefined && {
        hijriDateText: nextHijriDateText,
      }),
      ...(input.city !== undefined && {
        city: requireNonBlankText(input.city, 'Kota surat'),
      }),
      ...(input.subject !== undefined && {
        subject:
          existing.status === 'DRAFT'
            ? requireNonBlankText(input.subject, 'Perihal surat')
            : input.subject.trim(),
      }),
      ...(input.recipientSummary !== undefined && {
        recipientSummary: normalizeNullableText(input.recipientSummary),
      }),
      ...(input.attachmentLabel !== undefined && {
        attachmentLabel: requireNonBlankText(
          input.attachmentLabel,
          'Label lampiran',
        ),
      }),
      ...(input.showRecipientBlock !== undefined && {
        showRecipientBlock: input.showRecipientBlock,
      }),
      ...(input.recipientHtml !== undefined && {
        recipientHtml:
          input.recipientHtml === null
            ? null
            : this.sanitizer.sanitize(input.recipientHtml),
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
        bodyHtml:
          input.bodyHtml === null
            ? null
            : this.sanitizer.sanitize(input.bodyHtml),
      }),
      ...(input.decreeSections !== undefined && {
        decreeSections:
          input.decreeSections === null
            ? null
            : parseDecreeSections(input.decreeSections),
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
      ...(input.signerId !== undefined && { signerId: input.signerId }),
      ...(input.useDigitalSignature !== undefined && {
        useDigitalSignature: input.useDigitalSignature,
      }),
      ...(input.useDigitalStamp !== undefined && {
        useDigitalStamp: input.useDigitalStamp,
      }),
      ...(input.subjectEntityType !== undefined && {
        subjectEntityType: normalizeNullableText(input.subjectEntityType),
      }),
      ...(input.subjectEntityId !== undefined && {
        subjectEntityId: input.subjectEntityId,
      }),
      ...(input.notes !== undefined && {
        notes: normalizeNullableText(input.notes),
      }),
    }

    const updated = await this.letters.update(existing.id, repoInput)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.caller.id,
      action: 'correspondence-letters.update',
      resource: 'outgoing_letter',
      resourceId: updated.id,
      metadata: {
        status: updated.status,
        subject: updated.subject,
      },
    })

    return updated
  }
}
