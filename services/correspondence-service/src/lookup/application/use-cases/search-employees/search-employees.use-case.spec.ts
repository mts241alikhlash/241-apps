import { ServiceUnavailableException } from '@nestjs/common'
import { SearchEmployeesUseCase } from './search-employees.use-case.js'

const EMPLOYEES = [
  {
    id: 'emp-1',
    userId: 'u-1',
    nip: '198001012005011001',
    positions: ['Kepala Madrasah'],
  },
  {
    id: 'emp-2',
    userId: 'u-2',
    nip: null,
    positions: ['Staf Tata Usaha', 'Operator'],
  },
]

const PROFILES = [
  {
    userId: 'u-1',
    name: 'Ustadz Ahmad',
    gender: 'MALE',
    birthPlace: 'Garut',
    birthDate: '1980-01-01T00:00:00.000Z',
  },
  {
    userId: 'u-2',
    name: 'Dewi Kartika',
    gender: 'FEMALE',
    birthPlace: 'Bandung',
    birthDate: '1990-05-05T00:00:00.000Z',
  },
]

describe('SearchEmployeesUseCase', () => {
  it('joins hr directory with profile names, filters by name/nip/positions, sorts, and limits', async () => {
    const useCase = new SearchEmployeesUseCase(
      {
        listDirectory: vi.fn().mockResolvedValue(EMPLOYEES),
      },
      {
        findByUserIds: vi.fn().mockResolvedValue(PROFILES),
      },
    )

    const all = await useCase.execute({ limit: 1 })
    expect(all).toEqual({
      items: [
        {
          id: 'emp-2',
          userId: 'u-2',
          name: 'Dewi Kartika',
          nip: null,
          positions: ['Staf Tata Usaha', 'Operator'],
        },
      ],
      degraded: false,
    })

    const byNip = await useCase.execute({ search: '19800101' })
    expect(byNip.items.map((i) => i.id)).toEqual(['emp-1'])

    const byPosition = await useCase.execute({ search: 'tata usaha' })
    expect(byPosition.items.map((i) => i.id)).toEqual(['emp-2'])

    const byName = await useCase.execute({ search: 'ahmad' })
    expect(byName.items.map((i) => i.id)).toEqual(['emp-1'])
  })

  it('returns empty items with degraded=true when hr-service or profile-batch throws', async () => {
    const hrDown = new SearchEmployeesUseCase(
      {
        listDirectory: vi
          .fn()
          .mockRejectedValue(new ServiceUnavailableException('hr down')),
      },
      { findByUserIds: vi.fn() },
    )
    await expect(hrDown.execute({})).resolves.toEqual({
      items: [],
      degraded: true,
    })

    const profileDown = new SearchEmployeesUseCase(
      {
        listDirectory: vi.fn().mockResolvedValue(EMPLOYEES),
      },
      {
        findByUserIds: vi.fn().mockRejectedValue(new Error('network error')),
      },
    )
    await expect(profileDown.execute({ search: 'ahmad' })).resolves.toEqual({
      items: [],
      degraded: true,
    })
  })
})
