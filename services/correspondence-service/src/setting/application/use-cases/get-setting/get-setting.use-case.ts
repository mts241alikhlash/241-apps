import { Injectable, Logger, Optional } from '@nestjs/common'
import {
  ISchoolProfileLookupPort,
  type SchoolProfileReadModel,
} from '../../../../platform/school-profile/school-profile.port.js'
import {
  type CorrespondenceSettingRecord,
  DEFAULT_CORRESPONDENCE_SETTING_VALUES,
} from '../../../domain/entities/correspondence-setting.entity.js'
import {
  ICorrespondenceSettingRepository,
  type UpsertCorrespondenceSettingRepoInput,
} from '../../../domain/repositories/correspondence-setting.repository.js'

function nonBlankOrUndefined(
  value: string | null | undefined,
): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function isBlankOrNull(value: string | null | undefined): boolean {
  return typeof value !== 'string' || value.trim().length === 0
}

function isUnconfiguredSetting(setting: CorrespondenceSettingRecord): boolean {
  if (setting.updatedById !== null) return false
  if (
    setting.institutionCode !==
    DEFAULT_CORRESPONDENCE_SETTING_VALUES.institutionCode
  ) {
    return false
  }
  const hasDefaultAddress =
    isBlankOrNull(setting.addressLines) ||
    setting.addressLines === DEFAULT_CORRESPONDENCE_SETTING_VALUES.addressLines
  return (
    hasDefaultAddress &&
    isBlankOrNull(setting.phone) &&
    isBlankOrNull(setting.email) &&
    isBlankOrNull(setting.accreditationBar)
  )
}

function buildBootstrapInput(
  profile: SchoolProfileReadModel | null,
): UpsertCorrespondenceSettingRepoInput {
  if (!profile) return {}
  const address = nonBlankOrUndefined(profile.address)
  const phone = nonBlankOrUndefined(profile.phone)
  const email = nonBlankOrUndefined(profile.email)
  const nsm = nonBlankOrUndefined(profile.nsm)
  return {
    ...(address !== undefined && { addressLines: address }),
    ...(phone !== undefined && { phone }),
    ...(email !== undefined && { email }),
    ...(nsm !== undefined && { accreditationBar: `NSM: ${nsm}` }),
  }
}

@Injectable()
export class GetSettingUseCase {
  private readonly logger = new Logger(GetSettingUseCase.name)

  constructor(
    private readonly settings: ICorrespondenceSettingRepository,
    @Optional()
    private readonly schoolProfileLookup?: ISchoolProfileLookupPort,
  ) {}

  async execute(): Promise<CorrespondenceSettingRecord> {
    const existing = await this.settings.findDefault()
    if (!existing) {
      const profile = await this.fetchProfileSafely()
      return this.settings.upsertDefault(buildBootstrapInput(profile))
    }

    if (!isUnconfiguredSetting(existing)) {
      return existing
    }

    const profile = await this.fetchProfileSafely()
    const input = buildBootstrapInput(profile)
    if (Object.keys(input).length === 0) {
      return existing
    }
    return this.settings.upsertDefault(input)
  }

  private async fetchProfileSafely(): Promise<SchoolProfileReadModel | null> {
    if (!this.schoolProfileLookup) return null
    try {
      return await this.schoolProfileLookup.getProfile()
    } catch (error: unknown) {
      this.logger.warn(
        `School profile bootstrap skipped due to lookup failure: ${String(error)}`,
      )
      return null
    }
  }
}
