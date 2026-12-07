import type { CorrespondenceSettingRecord } from '../../../domain/entities/correspondence-setting.entity.js'
import type { ICorrespondenceSettingRepository } from '../../../domain/repositories/correspondence-setting.repository.js'
import { GetSettingUseCase } from './get-setting.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

function sampleSetting(
  overrides?: Partial<CorrespondenceSettingRecord>,
): CorrespondenceSettingRecord {
  return {
    id: '22222222-2222-4222-8222-222222222222',
    key: 'default',
    institutionCode: 'PPI-MTs',
    defaultCity: 'Bandung',
    arabicInstitutionName: 'المدرسة الثانوية برساتوان إسلام ٢٤١ الإخلاص',
    institutionTitle: 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH',
    addressLines: 'Bandung, Jawa Barat',
    phone: null,
    email: null,
    accreditationBar: null,
    logoStorageKey: null,
    stampStorageKey: null,
    basmalahStorageKey: null,
    closingMottoArabic:
      'اللَّهُ يَأْخُذُ بِأَيْدِيْنَا إِلَى مَا فِيْهِ خَيْرٌ لِلْإِسْلاَمِ وَ الْمُسْلِمِيْن',
    defaultNumberPattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
    updatedById: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('GetSettingUseCase', () => {
  it('returns existing default setting without bootstrapping', async () => {
    const existing = sampleSetting({ institutionCode: 'MTs-241' })
    const settings = {
      findDefault: vi.fn().mockResolvedValue(existing),
      upsertDefault: vi.fn(),
    } as unknown as ICorrespondenceSettingRepository

    const useCase = new GetSettingUseCase(settings)
    const result = await useCase.execute()

    expect(result).toEqual(existing)
    expect(settings.upsertDefault).not.toHaveBeenCalled()
  })

  it('bootstraps default setting row when none exists yet', async () => {
    const bootstrapped = sampleSetting()
    const settings = {
      findDefault: vi.fn().mockResolvedValue(null),
      upsertDefault: vi.fn().mockResolvedValue(bootstrapped),
    } as unknown as ICorrespondenceSettingRepository

    const useCase = new GetSettingUseCase(settings)
    const result = await useCase.execute()

    expect(settings.upsertDefault).toHaveBeenCalledWith({})
    expect(result).toEqual(bootstrapped)
  })
})
