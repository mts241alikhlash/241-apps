import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { DEFAULT_CORRESPONDENCE_SETTING_VALUES } from '../../../../setting/domain/entities/correspondence-setting.entity.js'
import { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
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
import type { CorrespondenceSignerRecord } from '../../../../signer/domain/entities/correspondence-signer.entity.js'
import { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import { ILetterTemplateRepository } from '../../../../template/domain/repositories/letter-template.repository.js'
import type {
  OutgoingLetterCaller,
  OutgoingLetterRecord,
} from '../../../domain/entities/outgoing-letter.entity.js'
import {
  assertSignDigitalAllowed,
  buildLetterheadSnapshot,
  buildSignerSnapshot,
  parseOutgoingLetterDate,
} from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import {
  type CreateOutgoingLetterRepoInput,
  IOutgoingLetterRepository,
} from '../../../domain/repositories/outgoing-letter.repository.js'

export interface CreateOutgoingLetterInput {
  caller: OutgoingLetterCaller
  categoryId: string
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
  issueImmediately?: boolean
}

@Injectable()
export class CreateOutgoingLetterUseCase {
  private readonly logger = new Logger(CreateOutgoingLetterUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly templates: ILetterTemplateRepository,
    private readonly settings: ICorrespondenceSettingRepository,
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly sanitizer: HtmlSanitizerService,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: CreateOutgoingLetterInput,
  ): Promise<OutgoingLetterRecord> {
    assertSignDigitalAllowed(
      input.caller,
      input.useDigitalSignature,
      input.useDigitalStamp,
    )

    const category = await this.categories.findById(input.categoryId)
    if (!category) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }
    if (!category.isActive) {
      throw new BadRequestException('Kategori surat tidak aktif')
    }

    const template = input.templateId
      ? await this.templates.findById(input.templateId)
      : null
    if (input.templateId && !template) {
      throw new NotFoundException('Template surat tidak ditemukan')
    }

    let signer: CorrespondenceSignerRecord | null = null
    if (input.signerId) {
      signer = await this.signers.findById(input.signerId)
      if (!signer) {
        throw new NotFoundException('Penandatangan tidak ditemukan')
      }
      if (!signer.isActive) {
        throw new BadRequestException('Penandatangan tidak aktif')
      }
    }

    const mode: OutgoingLetterMode = input.mode ?? 'COMPOSED'
    if (mode === 'RESERVED_ONLY') {
      throw new BadRequestException(
        'Gunakan endpoint reservasi untuk membuat surat reservasi nomor',
      )
    }

    const layoutType: LetterLayoutType =
      input.layoutType ??
      template?.layoutType ??
      (mode === 'EXTERNAL_UPLOAD' ? 'FORMAL_LETTER' : category.defaultLayout)

    const letterDate = input.letterDate
      ? this.schoolTime.today(parseOutgoingLetterDate(input.letterDate))
      : this.schoolTime.today()
    const letterYear = resolveLetterYear(letterDate)
    const hijriDateText =
      input.hijriDateText !== undefined
        ? (normalizeNullableText(input.hijriDateText) ?? null)
        : formatHijriDate(letterDate)

    const setting = await this.settings.findDefault()
    const city =
      input.city !== undefined
        ? requireNonBlankText(input.city, 'Kota surat')
        : (setting?.defaultCity ??
          DEFAULT_CORRESPONDENCE_SETTING_VALUES.defaultCity)

    const subject = requireNonBlankText(
      input.subject ?? template?.defaultSubject,
      'Perihal surat',
    )

    const attachmentLabel =
      input.attachmentLabel !== undefined
        ? requireNonBlankText(input.attachmentLabel, 'Label lampiran')
        : (template?.defaultAttachmentLabel ?? '-')

    const decreeSections =
      input.decreeSections !== undefined
        ? input.decreeSections === null
          ? null
          : parseDecreeSections(input.decreeSections)
        : (template?.decreeSections ?? null)

    const repoInput: CreateOutgoingLetterRepoInput = {
      categoryId: category.id,
      templateId: template?.id ?? null,
      mode,
      layoutType,
      letterYear,
      letterDate,
      hijriDateText,
      city,
      subject,
      recipientSummary: normalizeNullableText(input.recipientSummary) ?? null,
      attachmentLabel,
      showRecipientBlock:
        input.showRecipientBlock ?? template?.showRecipientBlock ?? true,
      recipientHtml:
        input.recipientHtml !== undefined
          ? input.recipientHtml === null
            ? null
            : this.sanitizer.sanitize(input.recipientHtml)
          : (template?.defaultRecipientHtml ?? null),
      showBasmalah: input.showBasmalah ?? template?.showBasmalah ?? false,
      showHijriDate: input.showHijriDate ?? template?.showHijriDate ?? true,
      showClosingMotto:
        input.showClosingMotto ?? template?.showClosingMotto ?? true,
      bodyHtml:
        input.bodyHtml !== undefined
          ? input.bodyHtml === null
            ? null
            : this.sanitizer.sanitize(input.bodyHtml)
          : (template?.bodyHtml ?? null),
      decreeSections,
      hasAppendix: input.hasAppendix ?? template?.hasAppendix ?? false,
      appendixTitle:
        input.appendixTitle !== undefined
          ? (normalizeNullableText(input.appendixTitle) ?? null)
          : (template?.appendixTitle ?? null),
      appendixHtml:
        input.appendixHtml !== undefined
          ? input.appendixHtml === null
            ? null
            : this.sanitizer.sanitize(input.appendixHtml)
          : (template?.appendixHtml ?? null),
      signerId: signer?.id ?? null,
      useDigitalSignature: input.useDigitalSignature ?? false,
      useDigitalStamp: input.useDigitalStamp ?? false,
      subjectEntityType: normalizeNullableText(input.subjectEntityType) ?? null,
      subjectEntityId: input.subjectEntityId ?? null,
      notes: normalizeNullableText(input.notes) ?? null,
      createdById: input.caller.id,
      updatedById: input.caller.id,
    }

    if (input.issueImmediately === true) {
      if (mode === 'COMPOSED' && !signer) {
        throw new BadRequestException(
          'Penandatangan wajib dipilih sebelum menerbitkan surat',
        )
      }
      if (layoutType === 'DECREE') {
        parseDecreeSections(decreeSections)
      }
      const letterheadSnapshot = buildLetterheadSnapshot(setting)
      const signerSnapshot = signer ? buildSignerSnapshot(signer) : null
      const issued = await this.letters.createAndIssueInTransaction({
        ...repoInput,
        letterheadSnapshot,
        signerSnapshot,
        issuedAt: new Date(),
        issuedById: input.caller.id,
        numbering: {
          pattern:
            category.numberPattern ??
            setting?.defaultNumberPattern ??
            DEFAULT_CORRESPONDENCE_SETTING_VALUES.defaultNumberPattern,
          padding: category.sequencePadding,
          institutionCode: letterheadSnapshot.institutionCode,
          categoryCode: category.code,
        },
      })
      await safeWriteAudit(this.logger, this.createAuditLog, {
        userId: input.caller.id,
        action: 'correspondence-letters.issue',
        resource: 'outgoing_letter',
        resourceId: issued.id,
        metadata: {
          letterNumber: issued.letterNumber,
          status: issued.status,
          issueImmediately: true,
        },
      })
      return issued
    }

    const created = await this.letters.create(repoInput)
    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.caller.id,
      action: 'correspondence-letters.create',
      resource: 'outgoing_letter',
      resourceId: created.id,
      metadata: {
        categoryId: created.categoryId,
        mode: created.mode,
        status: created.status,
      },
    })
    return created
  }
}
