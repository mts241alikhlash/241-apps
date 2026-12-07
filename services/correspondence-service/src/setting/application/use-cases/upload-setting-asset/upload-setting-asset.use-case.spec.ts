import { BadRequestException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { CorrespondenceSettingRecord } from '../../../domain/entities/correspondence-setting.entity.js'
import type { ICorrespondenceSettingRepository } from '../../../domain/repositories/correspondence-setting.repository.js'
import { UploadSettingAssetUseCase } from './upload-setting-asset.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-07T00:00:00.000Z')
const PNG_BUFFER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PDF_BUFFER = Buffer.from('%PDF-1.7')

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

function createHarness(
  initial: CorrespondenceSettingRecord | null,
  referencedBySnapshot = false,
) {
  let state = initial
  const settings = {
    findDefault: vi.fn().mockImplementation(() => Promise.resolve(state)),
    upsertDefault: vi
      .fn()
      .mockImplementation((input: Record<string, unknown>) => {
        state = {
          ...(state ?? sampleSetting()),
          ...input,
          updatedAt: NOW,
        }
        return Promise.resolve(state)
      }),
    isStorageKeyReferencedBySnapshot: vi
      .fn()
      .mockResolvedValue(referencedBySnapshot),
  } as unknown as ICorrespondenceSettingRepository

  const storage = {
    uploadFile: vi.fn((_buf: Buffer, key: string) => Promise.resolve(key)),
    deleteFile: vi.fn().mockResolvedValue(undefined),
  } as unknown as StorageService

  const auditExecute = vi.fn().mockResolvedValue(undefined)
  const createAuditLog = {
    execute: auditExecute,
  } as unknown as CreateAuditLogUseCase

  const useCase = new UploadSettingAssetUseCase(
    settings,
    storage,
    createAuditLog,
  )

  return { useCase, settings, storage, auditExecute }
}

describe('UploadSettingAssetUseCase', () => {
  it('rejects invalid asset slot before reading file or touching S3', async () => {
    const { useCase, storage } = createHarness(sampleSetting())

    await expect(
      useCase.execute({
        slot: 'watermark',
        actorId: ACTOR_ID,
        file: {
          buffer: PNG_BUFFER,
          size: PNG_BUFFER.length,
          originalName: 'logo.png',
        },
      }),
    ).rejects.toThrow(BadRequestException)

    expect(storage.uploadFile).not.toHaveBeenCalled()
  })

  it('rejects non-image payload before touching S3', async () => {
    const { useCase, storage } = createHarness(sampleSetting())

    await expect(
      useCase.execute({
        slot: 'logo',
        actorId: ACTOR_ID,
        file: {
          buffer: PDF_BUFFER,
          size: PDF_BUFFER.length,
          originalName: 'disguised.png',
        },
      }),
    ).rejects.toThrow(BadRequestException)

    expect(storage.uploadFile).not.toHaveBeenCalled()
  })

  it('uploads valid PNG under correspondence/assets/<slot>-<uuid>.png and deletes unreferenced old key', async () => {
    const oldKey = 'correspondence/assets/logo-old.png'
    const { useCase, settings, storage, auditExecute } = createHarness(
      sampleSetting({ logoStorageKey: oldKey }),
      false,
    )

    const updated = await useCase.execute({
      slot: 'logo',
      actorId: ACTOR_ID,
      file: {
        buffer: PNG_BUFFER,
        size: PNG_BUFFER.length,
        originalName: 'kop-logo.png',
      },
    })

    expect(updated.logoStorageKey).toMatch(
      /^correspondence\/assets\/logo-[0-9a-f-]+\.png$/,
    )
    expect(storage.uploadFile).toHaveBeenCalledWith(
      PNG_BUFFER,
      updated.logoStorageKey,
      'image/png',
    )
    expect(settings.isStorageKeyReferencedBySnapshot).toHaveBeenCalledWith(
      oldKey,
    )
    expect(storage.deleteFile).toHaveBeenCalledWith(oldKey)
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-settings.asset-upload',
        resource: 'correspondence_setting',
        resourceId: updated.id,
      }),
    )
  })

  it('retains previous S3 key when isStorageKeyReferencedBySnapshot returns true', async () => {
    const oldKey = 'correspondence/assets/stamp-old.png'
    const { useCase, settings, storage } = createHarness(
      sampleSetting({ stampStorageKey: oldKey }),
      true,
    )

    const updated = await useCase.execute({
      slot: 'stamp',
      actorId: ACTOR_ID,
      file: {
        buffer: PNG_BUFFER,
        size: PNG_BUFFER.length,
        originalName: 'stempel.png',
      },
    })

    expect(updated.stampStorageKey).toMatch(
      /^correspondence\/assets\/stamp-[0-9a-f-]+\.png$/,
    )
    expect(settings.isStorageKeyReferencedBySnapshot).toHaveBeenCalledWith(
      oldKey,
    )
    expect(storage.deleteFile).not.toHaveBeenCalled()
  })

  it('deletes newly uploaded object if database persistence fails', async () => {
    const { useCase, settings, storage } = createHarness(sampleSetting())
    vi.mocked(settings.upsertDefault).mockRejectedValueOnce(
      new Error('db write failure'),
    )

    await expect(
      useCase.execute({
        slot: 'basmalah',
        actorId: ACTOR_ID,
        file: {
          buffer: PNG_BUFFER,
          size: PNG_BUFFER.length,
          originalName: 'basmalah.png',
        },
      }),
    ).rejects.toThrow('db write failure')

    expect(storage.deleteFile).toHaveBeenCalledWith(
      expect.stringMatching(
        /^correspondence\/assets\/basmalah-[0-9a-f-]+\.png$/,
      ),
    )
  })

  it('succeeds even if deleting unreferenced old S3 object throws', async () => {
    const oldKey = 'correspondence/assets/logo-old.png'
    const { useCase, storage } = createHarness(
      sampleSetting({ logoStorageKey: oldKey }),
      false,
    )
    vi.mocked(storage.deleteFile).mockRejectedValueOnce(new Error('s3 timeout'))

    const updated = await useCase.execute({
      slot: 'logo',
      actorId: ACTOR_ID,
      file: {
        buffer: PNG_BUFFER,
        size: PNG_BUFFER.length,
        originalName: 'logo-new.png',
      },
    })

    expect(updated.logoStorageKey).toMatch(
      /^correspondence\/assets\/logo-[0-9a-f-]+\.png$/,
    )
  })
})
