import { BadRequestException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { CorrespondenceSettingRecord } from '../../../domain/entities/correspondence-setting.entity.js'
import type { ICorrespondenceSettingRepository } from '../../../domain/repositories/correspondence-setting.repository.js'
import { UpdateSettingUseCase } from './update-setting.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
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
    updatedById: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('UpdateSettingUseCase', () => {
  it('trims required strings, normalizes empty nullable fields, and records audit log', async () => {
    const saved = sampleSetting({
      institutionCode: 'MTs-241',
      phone: null,
      email: 'tu@mts241alikhlash.sch.id',
    })
    const settings = {
      upsertDefault: vi.fn().mockResolvedValue(saved),
    } as unknown as ICorrespondenceSettingRepository
    const auditExecute = vi.fn().mockResolvedValue(undefined)
    const createAuditLog = {
      execute: auditExecute,
    } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateSettingUseCase(settings, createAuditLog)
    const result = await useCase.execute({
      actorId: ACTOR_ID,
      institutionCode: '  MTs-241  ',
      phone: '   ',
      email: ' tu@mts241alikhlash.sch.id ',
    })

    expect(settings.upsertDefault).toHaveBeenCalledWith({
      institutionCode: 'MTs-241',
      phone: null,
      email: 'tu@mts241alikhlash.sch.id',
      updatedById: ACTOR_ID,
    })
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-settings.update',
        resource: 'correspondence_setting',
        resourceId: saved.id,
      }),
    )
    expect(result).toEqual(saved)
  })

  it('rejects whitespace-only required strings', async () => {
    const settings = {
      upsertDefault: vi.fn(),
    } as unknown as ICorrespondenceSettingRepository
    const createAuditLog = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateSettingUseCase(settings, createAuditLog)

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        institutionCode: '   ',
      }),
    ).rejects.toThrow(BadRequestException)
    expect(settings.upsertDefault).not.toHaveBeenCalled()
  })
})
