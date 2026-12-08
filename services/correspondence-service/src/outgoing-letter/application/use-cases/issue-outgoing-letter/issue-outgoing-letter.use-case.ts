import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { DEFAULT_CORRESPONDENCE_SETTING_VALUES } from '../../../../setting/domain/entities/correspondence-setting.entity.js'
import { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
import { parseDecreeSections } from '../../../../shared/domain/decree-sections.policy.js'
import { requireNonBlankText } from '../../../../shared/domain/text-normalization.policy.js'
import type { CorrespondenceSignerRecord } from '../../../../signer/domain/entities/correspondence-signer.entity.js'
import { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import type {
  OutgoingLetterCaller,
  OutgoingLetterRecord,
} from '../../../domain/entities/outgoing-letter.entity.js'
import {
  assertOutgoingLetterIssuable,
  assertSignDigitalAllowed,
  buildLetterheadSnapshot,
  buildSignerSnapshot,
} from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

@Injectable()
export class IssueOutgoingLetterUseCase {
  private readonly logger = new Logger(IssueOutgoingLetterUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly categories: ILetterCategoryRepository,
    private readonly settings: ICorrespondenceSettingRepository,
    private readonly signers: ICorrespondenceSignerRepository,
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

    assertOutgoingLetterIssuable(existing.status)
    assertSignDigitalAllowed(
      caller,
      existing.useDigitalSignature,
      existing.useDigitalStamp,
    )

    if (existing.mode === 'RESERVED_ONLY') {
      throw new BadRequestException(
        'Surat reservasi nomor harus dilengkapi sebagai surat tertulis atau arsip eksternal sebelum diterbitkan',
      )
    }

    const subject = requireNonBlankText(existing.subject, 'Perihal surat')

    const category = await this.categories.findById(existing.categoryId)
    if (!category) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }

    if (existing.mode === 'COMPOSED' && !existing.signerId) {
      throw new BadRequestException(
        'Penandatangan wajib dipilih sebelum menerbitkan surat',
      )
    }

    let signer: CorrespondenceSignerRecord | null = null
    if (existing.signerId) {
      signer = await this.signers.findById(existing.signerId)
      if (!signer) {
        throw new NotFoundException('Penandatangan tidak ditemukan')
      }
      if (!signer.isActive) {
        throw new BadRequestException('Penandatangan tidak aktif')
      }
    }

    if (existing.layoutType === 'DECREE') {
      parseDecreeSections(existing.decreeSections)
    }

    const setting = await this.settings.findDefault()
    const letterheadSnapshot = buildLetterheadSnapshot(setting)
    const signerSnapshot = signer ? buildSignerSnapshot(signer) : null

    const issued = await this.letters.issueInTransaction(existing.id, {
      expectedUpdatedAt: existing.updatedAt,
      subject,
      letterheadSnapshot,
      signerSnapshot,
      issuedAt: new Date(),
      issuedById: caller.id,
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
      userId: caller.id,
      action: 'correspondence-letters.issue',
      resource: 'outgoing_letter',
      resourceId: issued.id,
      metadata: {
        letterNumber: issued.letterNumber,
        fromStatus: existing.status,
        status: issued.status,
      },
    })

    return issued
  }
}
