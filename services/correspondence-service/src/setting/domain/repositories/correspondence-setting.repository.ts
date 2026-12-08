import type { CorrespondenceSettingRecord } from '../entities/correspondence-setting.entity.js'

export interface UpsertCorrespondenceSettingRepoInput {
  institutionCode?: string
  defaultCity?: string
  arabicInstitutionName?: string
  institutionTitle?: string
  addressLines?: string
  phone?: string | null
  email?: string | null
  accreditationBar?: string | null
  logoStorageKey?: string | null
  stampStorageKey?: string | null
  basmalahStorageKey?: string | null
  closingMottoArabic?: string
  defaultNumberPattern?: string
  updatedById?: string | null
}

export abstract class ICorrespondenceSettingRepository {
  abstract findDefault(): Promise<CorrespondenceSettingRecord | null>
  abstract upsertDefault(
    input: UpsertCorrespondenceSettingRepoInput,
  ): Promise<CorrespondenceSettingRecord>
  abstract isStorageKeyReferencedBySnapshot(
    storageKey: string,
  ): Promise<boolean>
}
