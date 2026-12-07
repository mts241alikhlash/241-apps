import { Injectable, Logger } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import type { CorrespondenceSettingRecord } from '../../../domain/entities/correspondence-setting.entity.js'
import {
  ICorrespondenceSettingRepository,
  type UpsertCorrespondenceSettingRepoInput,
} from '../../../domain/repositories/correspondence-setting.repository.js'

export interface UpdateSettingInput {
  actorId: string
  institutionCode?: string
  defaultCity?: string
  arabicInstitutionName?: string
  institutionTitle?: string
  addressLines?: string
  phone?: string | null
  email?: string | null
  accreditationBar?: string | null
  closingMottoArabic?: string
  defaultNumberPattern?: string
}

@Injectable()
export class UpdateSettingUseCase {
  private readonly logger = new Logger(UpdateSettingUseCase.name)

  constructor(
    private readonly settings: ICorrespondenceSettingRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UpdateSettingInput,
  ): Promise<CorrespondenceSettingRecord> {
    const repoInput: UpsertCorrespondenceSettingRepoInput = {
      updatedById: input.actorId,
      ...(input.institutionCode !== undefined && {
        institutionCode: requireNonBlankText(
          input.institutionCode,
          'Kode lembaga',
        ),
      }),
      ...(input.defaultCity !== undefined && {
        defaultCity: requireNonBlankText(input.defaultCity, 'Kota default'),
      }),
      ...(input.arabicInstitutionName !== undefined && {
        arabicInstitutionName: requireNonBlankText(
          input.arabicInstitutionName,
          'Nama Arab lembaga',
        ),
      }),
      ...(input.institutionTitle !== undefined && {
        institutionTitle: requireNonBlankText(
          input.institutionTitle,
          'Nama lembaga',
        ),
      }),
      ...(input.addressLines !== undefined && {
        addressLines: requireNonBlankText(input.addressLines, 'Alamat'),
      }),
      ...(input.phone !== undefined && {
        phone: normalizeNullableText(input.phone),
      }),
      ...(input.email !== undefined && {
        email: normalizeNullableText(input.email),
      }),
      ...(input.accreditationBar !== undefined && {
        accreditationBar: normalizeNullableText(input.accreditationBar),
      }),
      ...(input.closingMottoArabic !== undefined && {
        closingMottoArabic: requireNonBlankText(
          input.closingMottoArabic,
          'Motto Arab',
        ),
      }),
      ...(input.defaultNumberPattern !== undefined && {
        defaultNumberPattern: requireNonBlankText(
          input.defaultNumberPattern,
          'Pola nomor surat',
        ),
      }),
    }

    const updated = await this.settings.upsertDefault(repoInput)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-settings.update',
      resource: 'correspondence_setting',
      resourceId: updated.id,
      metadata: {
        institutionCode: updated.institutionCode,
        defaultCity: updated.defaultCity,
      },
    })

    return updated
  }
}
