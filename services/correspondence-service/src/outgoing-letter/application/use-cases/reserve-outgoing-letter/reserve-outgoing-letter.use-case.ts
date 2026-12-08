import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { DEFAULT_CORRESPONDENCE_SETTING_VALUES } from '../../../../setting/domain/entities/correspondence-setting.entity.js'
import { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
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
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import { parseOutgoingLetterDate } from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

export interface ReserveOutgoingLetterInput {
  actorId: string
  categoryId: string
  mode?: OutgoingLetterMode
  layoutType?: LetterLayoutType
  letterDate?: string
  hijriDateText?: string | null
  city?: string
  subject?: string
  recipientSummary?: string | null
  notes?: string | null
}

@Injectable()
export class ReserveOutgoingLetterUseCase {
  private readonly logger = new Logger(ReserveOutgoingLetterUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly settings: ICorrespondenceSettingRepository,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: ReserveOutgoingLetterInput,
  ): Promise<OutgoingLetterRecord> {
    const category = await this.categories.findById(input.categoryId)
    if (!category) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }
    if (!category.isActive) {
      throw new BadRequestException('Kategori surat tidak aktif')
    }

    const setting = await this.settings.findDefault()
    const letterDate = input.letterDate
      ? this.schoolTime.today(parseOutgoingLetterDate(input.letterDate))
      : this.schoolTime.today()
    const letterYear = resolveLetterYear(letterDate)
    const hijriDateText =
      input.hijriDateText !== undefined
        ? (normalizeNullableText(input.hijriDateText) ?? null)
        : formatHijriDate(letterDate)

    const mode: OutgoingLetterMode = input.mode ?? 'RESERVED_ONLY'
    const layoutType: LetterLayoutType =
      input.layoutType ??
      (mode === 'EXTERNAL_UPLOAD' ? 'FORMAL_LETTER' : category.defaultLayout)
    const city =
      input.city !== undefined
        ? requireNonBlankText(input.city, 'Kota surat')
        : (setting?.defaultCity ??
          DEFAULT_CORRESPONDENCE_SETTING_VALUES.defaultCity)

    const reserved = await this.letters.reserveInTransaction({
      categoryId: category.id,
      mode,
      layoutType,
      letterYear,
      letterDate,
      hijriDateText,
      city,
      subject: input.subject !== undefined ? input.subject.trim() : '',
      recipientSummary: normalizeNullableText(input.recipientSummary) ?? null,
      notes: normalizeNullableText(input.notes) ?? null,
      createdById: input.actorId,
      numbering: {
        pattern:
          category.numberPattern ??
          setting?.defaultNumberPattern ??
          DEFAULT_CORRESPONDENCE_SETTING_VALUES.defaultNumberPattern,
        padding: category.sequencePadding,
        institutionCode:
          setting?.institutionCode ??
          DEFAULT_CORRESPONDENCE_SETTING_VALUES.institutionCode,
        categoryCode: category.code,
      },
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-letters.reserve',
      resource: 'outgoing_letter',
      resourceId: reserved.id,
      metadata: {
        letterNumber: reserved.letterNumber,
        categoryCode: category.code,
        letterYear,
      },
    })

    return reserved
  }
}
