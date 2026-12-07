import { BadRequestException } from '@nestjs/common'

export const SETTING_ASSET_SLOTS = ['logo', 'stamp', 'basmalah'] as const
export type SettingAssetSlot = (typeof SETTING_ASSET_SLOTS)[number]

export type SettingAssetKeyField =
  'logoStorageKey' | 'stampStorageKey' | 'basmalahStorageKey'

const ASSET_FIELD_BY_SLOT: Record<SettingAssetSlot, SettingAssetKeyField> = {
  logo: 'logoStorageKey',
  stamp: 'stampStorageKey',
  basmalah: 'basmalahStorageKey',
}

export const DEFAULT_CORRESPONDENCE_SETTING_KEY = 'default'

export const DEFAULT_CORRESPONDENCE_SETTING_VALUES = {
  key: DEFAULT_CORRESPONDENCE_SETTING_KEY,
  institutionCode: 'PPI-MTs',
  defaultCity: 'Bandung',
  arabicInstitutionName: 'المدرسة الثانوية برساتوان إسلام ٢٤١ الإخلاص',
  institutionTitle: 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH',
  addressLines: 'Bandung, Jawa Barat',
  phone: null as string | null,
  email: null as string | null,
  accreditationBar: null as string | null,
  logoStorageKey: null as string | null,
  stampStorageKey: null as string | null,
  basmalahStorageKey: null as string | null,
  closingMottoArabic:
    'اللَّهُ يَأْخُذُ بِأَيْدِيْنَا إِلَى مَا فِيْهِ خَيْرٌ لِلْإِسْلاَمِ وَ الْمُسْلِمِيْن',
  defaultNumberPattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
}

export interface CorrespondenceSettingRecord {
  id: string
  key: string
  institutionCode: string
  defaultCity: string
  arabicInstitutionName: string
  institutionTitle: string
  addressLines: string
  phone: string | null
  email: string | null
  accreditationBar: string | null
  logoStorageKey: string | null
  stampStorageKey: string | null
  basmalahStorageKey: string | null
  closingMottoArabic: string
  defaultNumberPattern: string
  updatedById: string | null
  createdAt: Date
  updatedAt: Date
}

export function assertSettingAssetSlot(slot: string): SettingAssetSlot {
  if ((SETTING_ASSET_SLOTS as readonly string[]).includes(slot)) {
    return slot as SettingAssetSlot
  }
  throw new BadRequestException(
    `Slot aset tidak valid. Gunakan salah satu: ${SETTING_ASSET_SLOTS.join(', ')}`,
  )
}

export function settingAssetKeyField(
  slot: SettingAssetSlot,
): SettingAssetKeyField {
  return ASSET_FIELD_BY_SLOT[slot]
}
