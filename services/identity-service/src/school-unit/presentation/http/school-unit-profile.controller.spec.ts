import type { ISchoolUnitAddressRepository } from '../../domain/repositories/school-unit-address.repository.js'
import type { ISchoolUnitRepository } from '../../domain/repositories/school-unit.repository.js'
import { SchoolUnitProfileController } from './school-unit-profile.controller.js'

describe('SchoolUnitProfileController', () => {
  it('answers the madrasah numbers and its address in one line', async () => {
    const controller = new SchoolUnitProfileController(
      {
        findFirst: vi.fn().mockResolvedValue({
          id: 'su1',
          name: 'MTs',
          email: null,
          phone: null,
          nsm: '1212',
          npsn: '2027',
        }),
      } as unknown as ISchoolUnitRepository,
      {
        findBySchoolUnitId: vi.fn().mockResolvedValue({
          street: 'Kp. Sukamulya',
          rt: '002',
          rw: '008',
          village: 'Bojongkunci',
          district: 'Pameungpeuk',
          city: 'Bandung',
          province: 'Jawa Barat',
          postalCode: '40397',
        }),
      } as unknown as ISchoolUnitAddressRepository,
    )

    await expect(controller.profile()).resolves.toMatchObject({
      name: 'MTs',
      email: null,
      phone: null,
      nsm: '1212',
      npsn: '2027',
      address:
        'Kp. Sukamulya RT 002 RW 008, Bojongkunci, Pameungpeuk, Bandung, Jawa Barat 40397',
    })
  })

  it('includes extended profile fields, addressParts, coordinates, and active socialMedias while excluding npwp', async () => {
    const controller = new SchoolUnitProfileController(
      {
        findFirst: vi.fn().mockResolvedValue({
          id: 'su1',
          name: 'MTs Persis 241 Al-Ikhlash',
          surname: 'Al-Ikhlash',
          status: 'PRIVATE',
          npwp: '01.234.567.8-901.000',
          email: 'info@mts241.sch.id',
          phone: '022-5940123',
          website: 'https://mts241.sch.id',
          nsm: '121232040123',
          npsn: '20278901',
          type: { id: 't1', name: 'MTs' },
          socialMedias: [
            {
              id: 'susm1',
              socialMediaId: 'sm1',
              username: 'mts241_official',
              deletedAt: null,
              socialMedia: {
                id: 'sm1',
                name: 'Instagram',
                baseUrl: 'https://instagram.com/',
                deletedAt: null,
              },
            },
            {
              id: 'susm2',
              socialMediaId: 'sm2',
              username: 'deleted_handle',
              deletedAt: new Date('2026-01-01T00:00:00.000Z'),
              socialMedia: {
                id: 'sm2',
                name: 'Facebook',
                baseUrl: 'https://facebook.com/',
                deletedAt: null,
              },
            },
            {
              id: 'susm3',
              socialMediaId: 'sm3',
              username: '   ',
              deletedAt: null,
              socialMedia: {
                id: 'sm3',
                name: 'YouTube',
                baseUrl: 'https://youtube.com/@',
                deletedAt: null,
              },
            },
            {
              id: 'susm4',
              socialMediaId: 'sm4',
              username: null,
              deletedAt: null,
              socialMedia: {
                id: 'sm4',
                name: 'TikTok',
                baseUrl: 'https://tiktok.com/@',
                deletedAt: null,
              },
            },
            {
              id: 'susm5',
              socialMediaId: 'sm5',
              username: 'deleted_platform',
              deletedAt: null,
              socialMedia: {
                id: 'sm5',
                name: 'Twitter',
                baseUrl: 'https://x.com/',
                deletedAt: new Date('2026-01-02T00:00:00.000Z'),
              },
            },
          ],
        }),
      } as unknown as ISchoolUnitRepository,
      {
        findBySchoolUnitId: vi.fn().mockResolvedValue({
          id: 'addr1',
          street: 'Kp. Sukamulya',
          rt: '002',
          rw: '008',
          village: 'Bojongkunci',
          district: 'Pameungpeuk',
          city: 'Bandung',
          province: 'Jawa Barat',
          country: 'Indonesia',
          postalCode: '40397',
          isPrimary: true,
          latitude: -7.0245,
          longitude: 107.6012,
        }),
      } as unknown as ISchoolUnitAddressRepository,
    )

    const result = await controller.profile()

    expect(result).not.toBeNull()
    expect('npwp' in result!).toBe(false)
    expect(result).toEqual({
      name: 'MTs Persis 241 Al-Ikhlash',
      email: 'info@mts241.sch.id',
      phone: '022-5940123',
      nsm: '121232040123',
      npsn: '20278901',
      address:
        'Kp. Sukamulya RT 002 RW 008, Bojongkunci, Pameungpeuk, Bandung, Jawa Barat 40397',
      surname: 'Al-Ikhlash',
      status: 'PRIVATE',
      typeName: 'MTs',
      website: 'https://mts241.sch.id',
      latitude: -7.0245,
      longitude: 107.6012,
      addressParts: {
        street: 'Kp. Sukamulya',
        rt: '002',
        rw: '008',
        village: 'Bojongkunci',
        district: 'Pameungpeuk',
        city: 'Bandung',
        province: 'Jawa Barat',
        postalCode: '40397',
      },
      socialMedias: [
        {
          name: 'Instagram',
          baseUrl: 'https://instagram.com/',
          username: 'mts241_official',
        },
      ],
    })
  })

  it('returns null address fields when no address exists', async () => {
    const controller = new SchoolUnitProfileController(
      {
        findFirst: vi.fn().mockResolvedValue({
          id: 'su1',
          name: 'MTs',
          email: null,
          phone: null,
          nsm: '1212',
          npsn: '2027',
        }),
      } as unknown as ISchoolUnitRepository,
      {
        findBySchoolUnitId: vi.fn().mockResolvedValue(null),
      } as unknown as ISchoolUnitAddressRepository,
    )

    const result = await controller.profile()

    expect(result).toMatchObject({
      address: null,
      addressParts: null,
      latitude: null,
      longitude: null,
    })
  })

  it('returns null when no school unit exists', async () => {
    const controller = new SchoolUnitProfileController(
      {
        findFirst: vi.fn().mockResolvedValue(null),
      } as unknown as ISchoolUnitRepository,
      {
        findBySchoolUnitId: vi.fn(),
      } as unknown as ISchoolUnitAddressRepository,
    )

    await expect(controller.profile()).resolves.toBeNull()
  })
})
