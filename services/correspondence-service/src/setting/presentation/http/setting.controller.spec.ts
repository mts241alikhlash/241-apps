import { StreamableFile } from '@nestjs/common'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { DownloadSettingAssetUseCase } from '../../application/use-cases/download-setting-asset/download-setting-asset.use-case.js'
import type { GetSettingUseCase } from '../../application/use-cases/get-setting/get-setting.use-case.js'
import type { UpdateSettingUseCase } from '../../application/use-cases/update-setting/update-setting.use-case.js'
import type { UploadSettingAssetUseCase } from '../../application/use-cases/upload-setting-asset/upload-setting-asset.use-case.js'
import type { CorrespondenceSettingRecord } from '../../domain/entities/correspondence-setting.entity.js'
import { SettingController } from './setting.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'kepalatu',
  sessionId: 'session-1',
  roles: ['HEAD_OF_ADMINISTRATION'],
}

const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_SETTING: CorrespondenceSettingRecord = {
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
  updatedById: ACTOR.id,
  createdAt: NOW,
  updatedAt: NOW,
}

describe('SettingController', () => {
  it('returns setting DTO, delegates updates and uploads, and streams asset with security headers', async () => {
    const stream = Readable.from(['png'])
    const controller = new SettingController(
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_SETTING),
      } as unknown as GetSettingUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_SETTING),
      } as unknown as UpdateSettingUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_SETTING),
      } as unknown as UploadSettingAssetUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          stream,
          contentType: 'image/png',
          contentLength: 3,
        }),
      } as unknown as DownloadSettingAssetUseCase,
    )

    const fetched = await controller.getSetting()
    expect(fetched.institutionCode).toBe('PPI-MTs')
    expect(fetched.createdAt).toBe('2026-12-07T00:00:00.000Z')

    const updated = await controller.updateSetting(ACTOR, {
      defaultCity: 'Bandung',
    })
    expect(updated.defaultCity).toBe('Bandung')

    const uploaded = await controller.uploadAsset(ACTOR, 'logo', {
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      size: 4,
      originalname: 'logo.png',
    } as Express.Multer.File)
    expect(uploaded.logoStorageKey).toBe('correspondence/assets/logo-1.png')

    const setHeaders = vi.fn()
    const res = { set: setHeaders } as unknown as Response
    const asset = await controller.downloadAsset('logo', res)

    expect(asset).toBeInstanceOf(StreamableFile)
    expect(setHeaders).toHaveBeenCalledWith({
      'Content-Type': 'image/png',
      'Content-Length': '3',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
  })
})
