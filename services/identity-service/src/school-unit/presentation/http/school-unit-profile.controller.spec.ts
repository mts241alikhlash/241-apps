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
      nsm: '1212',
      npsn: '2027',
      address:
        'Kp. Sukamulya RT 002 RW 008, Bojongkunci, Pameungpeuk, Bandung, Jawa Barat 40397',
    })
  })
})
