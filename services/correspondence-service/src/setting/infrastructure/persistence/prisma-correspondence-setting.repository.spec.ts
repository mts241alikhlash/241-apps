import type { PrismaService } from '../../../core/database/prisma.service.js'
import { PrismaCorrespondenceSettingRepository } from './prisma-correspondence-setting.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

describe('PrismaCorrespondenceSettingRepository', () => {
  it('checks letterheadSnapshot JSON paths for logo, stamp, and basmalah keys', async () => {
    const outgoingCount = vi.fn().mockResolvedValue(1)
    const prisma = {
      correspondenceSetting: {
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
      outgoingLetter: {
        count: outgoingCount,
      },
    } as unknown as PrismaService

    const repo = new PrismaCorrespondenceSettingRepository(prisma)
    const referenced = await repo.isStorageKeyReferencedBySnapshot(
      'correspondence/assets/logo-1.png',
    )

    expect(referenced).toBe(true)
    expect(outgoingCount).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        OR: [
          {
            letterheadSnapshot: {
              path: ['logoStorageKey'],
              equals: 'correspondence/assets/logo-1.png',
            },
          },
          {
            letterheadSnapshot: {
              path: ['stampStorageKey'],
              equals: 'correspondence/assets/logo-1.png',
            },
          },
          {
            letterheadSnapshot: {
              path: ['basmalahStorageKey'],
              equals: 'correspondence/assets/logo-1.png',
            },
          },
        ],
      },
    })
  })

  it('upserts default setting with fallback defaults on create and defined fields on update', async () => {
    const upsert = vi.fn().mockResolvedValue({
      id: 'setting-1',
      key: 'default',
      institutionCode: 'MTs-241',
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
      updatedById: 'user-1',
      createdAt: NOW,
      updatedAt: NOW,
    })
    const prisma = {
      correspondenceSetting: { upsert },
    } as unknown as PrismaService

    const repo = new PrismaCorrespondenceSettingRepository(prisma)
    await repo.upsertDefault({
      institutionCode: 'MTs-241',
      updatedById: 'user-1',
    })

    expect(upsert).toHaveBeenCalledWith({
      where: { key: 'default' },
      create: expect.objectContaining({
        key: 'default',
        institutionCode: 'MTs-241',
        defaultCity: 'Bandung',
        updatedById: 'user-1',
      }),
      update: {
        institutionCode: 'MTs-241',
        updatedById: 'user-1',
      },
    })
  })
})
