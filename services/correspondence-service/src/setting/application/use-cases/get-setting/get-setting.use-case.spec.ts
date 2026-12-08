import type { ISchoolProfileLookupPort } from '../../../../platform/school-profile/school-profile.port.js'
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

  it('bootstraps address, phone, email, and NSM from school profile when row is missing', async () => {
    const bootstrapped = sampleSetting({
      addressLines: 'Jl. Madrasah No. 1 Garut',
      phone: '0262-123456',
      email: 'info@mts241.sch.id',
      accreditationBar: 'NSM: 121232050001',
    })
    const settings = {
      findDefault: vi.fn().mockResolvedValue(null),
      upsertDefault: vi.fn().mockResolvedValue(bootstrapped),
    } as unknown as ICorrespondenceSettingRepository
    const schoolProfileLookup = {
      getProfile: vi.fn().mockResolvedValue({
        name: 'MTs Persis 241 Al-Ikhlash',
        address: 'Jl. Madrasah No. 1 Garut',
        phone: '0262-123456',
        email: 'info@mts241.sch.id',
        nsm: '121232050001',
        npsn: '20277777',
      }),
    } as unknown as ISchoolProfileLookupPort

    const useCase = new GetSettingUseCase(settings, schoolProfileLookup)
    const result = await useCase.execute()

    expect(settings.upsertDefault).toHaveBeenCalledWith({
      addressLines: 'Jl. Madrasah No. 1 Garut',
      phone: '0262-123456',
      email: 'info@mts241.sch.id',
      accreditationBar: 'NSM: 121232050001',
    })
    expect(result).toEqual(bootstrapped)
  })

  it('populates unconfigured seeded default setting once without failing if identity-service throws', async () => {
    const seeded = sampleSetting()
    const populated = sampleSetting({
      addressLines: 'Jl. Pesantren Garut',
      phone: '0262-555555',
    })
    const settingsDown = {
      findDefault: vi.fn().mockResolvedValue(seeded),
      upsertDefault: vi.fn(),
    } as unknown as ICorrespondenceSettingRepository
    const failingLookup = {
      getProfile: vi.fn().mockRejectedValue(new Error('identity down')),
    } as unknown as ISchoolProfileLookupPort

    const useCaseWhenDown = new GetSettingUseCase(settingsDown, failingLookup)
    await expect(useCaseWhenDown.execute()).resolves.toEqual(seeded)
    expect(settingsDown.upsertDefault).not.toHaveBeenCalled()

    const settingsUp = {
      findDefault: vi.fn().mockResolvedValue(seeded),
      upsertDefault: vi.fn().mockResolvedValue(populated),
    } as unknown as ICorrespondenceSettingRepository
    const workingLookup = {
      getProfile: vi.fn().mockResolvedValue({
        name: 'MTs 241',
        address: 'Jl. Pesantren Garut',
        phone: '0262-555555',
        email: null,
        nsm: null,
        npsn: null,
      }),
    } as unknown as ISchoolProfileLookupPort

    const useCaseWhenUp = new GetSettingUseCase(settingsUp, workingLookup)
    await expect(useCaseWhenUp.execute()).resolves.toEqual(populated)
    expect(settingsUp.upsertDefault).toHaveBeenCalledWith({
      addressLines: 'Jl. Pesantren Garut',
      phone: '0262-555555',
    })
  })

  it('never overwrites user-configured setting even when some profile fields stay null', async () => {
    const configuredByUser = sampleSetting({
      updatedById: '11111111-1111-4111-8111-111111111111',
    })
    const configuredPhone = sampleSetting({ phone: '0262-999' })
    const configuredAddress = sampleSetting({ addressLines: 'Jl. Kustom' })

    for (const existing of [
      configuredByUser,
      configuredPhone,
      configuredAddress,
    ]) {
      const upsertDefault = vi.fn()
      const getProfile = vi.fn()
      const useCase = new GetSettingUseCase(
        {
          findDefault: vi.fn().mockResolvedValue(existing),
          upsertDefault,
        } as unknown as ICorrespondenceSettingRepository,
        { getProfile },
      )

      await expect(useCase.execute()).resolves.toEqual(existing)
      expect(getProfile).not.toHaveBeenCalled()
      expect(upsertDefault).not.toHaveBeenCalled()
    }
  })
})
