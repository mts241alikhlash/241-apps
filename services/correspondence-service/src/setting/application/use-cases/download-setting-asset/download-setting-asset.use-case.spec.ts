import { BadRequestException, NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { CorrespondenceSettingRecord } from '../../../domain/entities/correspondence-setting.entity.js'
import type { ICorrespondenceSettingRepository } from '../../../domain/repositories/correspondence-setting.repository.js'
import { DownloadSettingAssetUseCase } from './download-setting-asset.use-case.js'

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
    logoStorageKey: 'correspondence/assets/logo-1.png',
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

describe('DownloadSettingAssetUseCase', () => {
  it('rejects invalid slot names with BadRequestException', async () => {
    const settings = {
      findDefault: vi.fn(),
    } as unknown as ICorrespondenceSettingRepository
    const storage = {
      getObjectStream: vi.fn(),
    } as unknown as StorageService
    const useCase = new DownloadSettingAssetUseCase(settings, storage)

    await expect(useCase.execute('banner')).rejects.toThrow(BadRequestException)
    expect(settings.findDefault).not.toHaveBeenCalled()
  })

  it('throws NotFoundException when setting or slot key is absent', async () => {
    const settings = {
      findDefault: vi
        .fn()
        .mockResolvedValue(sampleSetting({ stampStorageKey: null })),
    } as unknown as ICorrespondenceSettingRepository
    const storage = {
      getObjectStream: vi.fn(),
    } as unknown as StorageService
    const useCase = new DownloadSettingAssetUseCase(settings, storage)

    await expect(useCase.execute('stamp')).rejects.toThrow(NotFoundException)
    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })

  it('returns object stream metadata for configured slot', async () => {
    const stream = Readable.from(['png'])
    const settings = {
      findDefault: vi.fn().mockResolvedValue(sampleSetting()),
    } as unknown as ICorrespondenceSettingRepository
    const storage = {
      getObjectStream: vi.fn().mockResolvedValue({
        stream,
        contentType: 'image/png',
        contentLength: 3,
      }),
    } as unknown as StorageService
    const useCase = new DownloadSettingAssetUseCase(settings, storage)

    const result = await useCase.execute('logo')

    expect(storage.getObjectStream).toHaveBeenCalledWith(
      'correspondence/assets/logo-1.png',
    )
    expect(result).toEqual({
      stream,
      contentType: 'image/png',
      contentLength: 3,
    })
  })
})
