import type {
  EmployeePublicSummarySource,
  IEmployeeIdentityReadPort,
} from '../../../domain/repositories/employee-identity-read.port.js'
import { GetEmployeePublicSummaryUseCase } from './get-employee-public-summary.use-case.js'

function makePort(
  source: EmployeePublicSummarySource,
): IEmployeeIdentityReadPort {
  return {
    getPublicSummarySource: vi.fn().mockResolvedValue(source),
  } as unknown as IEmployeeIdentityReadPort
}

describe('GetEmployeePublicSummaryUseCase', () => {
  it('includes active LEADERSHIP holders even when isPrimary is false (dual-role teacher + principal/vice-principal)', async () => {
    const useCase = new GetEmployeePublicSummaryUseCase(
      makePort({
        totalEmployees: 2,
        positions: [
          {
            employeeId: 'emp-1',
            userId: 'user-1',
            positionName: 'Guru',
            categoryCode: 'EDUCATOR',
            isPrimary: true,
          },
          {
            employeeId: 'emp-1',
            userId: 'user-1',
            positionName: 'Kepala Madrasah',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
          {
            employeeId: 'emp-2',
            userId: 'user-2',
            positionName: 'Guru',
            categoryCode: 'EDUCATOR',
            isPrimary: true,
          },
          {
            employeeId: 'emp-2',
            userId: 'user-2',
            positionName: 'Wakamad Kurikulum',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
        ],
      }),
    )

    const result = await useCase.execute()

    expect(result).toEqual({
      totalEmployees: 2,
      teacherCount: 2,
      staffCount: 0,
      leadership: [
        { userId: 'user-1', positionName: 'Kepala Madrasah' },
        { userId: 'user-2', positionName: 'Wakamad Kurikulum' },
      ],
    })
  })

  it('orders leadership with Kepala Madrasah first (case-insensitive substring match), then alphabetical by positionName, then userId', async () => {
    const useCase = new GetEmployeePublicSummaryUseCase(
      makePort({
        totalEmployees: 5,
        positions: [
          {
            employeeId: 'emp-1',
            userId: 'user-z',
            positionName: 'Wakamad Kurikulum',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
          {
            employeeId: 'emp-2',
            userId: 'user-a',
            positionName: 'Bendahara Pimpinan',
            categoryCode: 'LEADERSHIP',
            isPrimary: true,
          },
          {
            employeeId: 'emp-3',
            userId: 'user-b',
            positionName: 'Wakamad Kurikulum',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
          {
            employeeId: 'emp-4',
            userId: 'user-c',
            positionName: 'Wakamad Kesantrian',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
          {
            employeeId: 'emp-5',
            userId: 'user-k',
            positionName: 'Plt. kepala madrasah',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
        ],
      }),
    )

    const result = await useCase.execute()

    expect(result.leadership).toEqual([
      { userId: 'user-k', positionName: 'Plt. kepala madrasah' },
      { userId: 'user-a', positionName: 'Bendahara Pimpinan' },
      { userId: 'user-c', positionName: 'Wakamad Kesantrian' },
      { userId: 'user-b', positionName: 'Wakamad Kurikulum' },
      { userId: 'user-z', positionName: 'Wakamad Kurikulum' },
    ])
  })

  it('counts distinct employeeId for teacherCount and staffCount independently of totalEmployees', async () => {
    const useCase = new GetEmployeePublicSummaryUseCase(
      makePort({
        totalEmployees: 5,
        positions: [
          {
            employeeId: 'emp-1',
            userId: 'user-1',
            positionName: 'Guru',
            categoryCode: 'EDUCATOR',
            isPrimary: true,
          },
          {
            employeeId: 'emp-1',
            userId: 'user-1',
            positionName: 'Guru Wali',
            categoryCode: 'EDUCATOR',
            isPrimary: false,
          },
          {
            employeeId: 'emp-1',
            userId: 'user-1',
            positionName: 'Wakamad Kurikulum',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
          {
            employeeId: 'emp-2',
            userId: 'user-2',
            positionName: 'Kepala TU',
            categoryCode: 'EDUCATION_STAFF',
            isPrimary: true,
          },
          {
            employeeId: 'emp-2',
            userId: 'user-2',
            positionName: 'Bendahara',
            categoryCode: 'EDUCATION_STAFF',
            isPrimary: false,
          },
          {
            employeeId: 'emp-3',
            userId: 'user-3',
            positionName: 'Guru',
            categoryCode: 'EDUCATOR',
            isPrimary: true,
          },
          {
            employeeId: 'emp-3',
            userId: 'user-3',
            positionName: 'Operator',
            categoryCode: 'EDUCATION_STAFF',
            isPrimary: false,
          },
        ],
      }),
    )

    const result = await useCase.execute()

    expect(result).toEqual({
      totalEmployees: 5,
      teacherCount: 2,
      staffCount: 2,
      leadership: [{ userId: 'user-1', positionName: 'Wakamad Kurikulum' }],
    })
  })

  it('excludes soft-deleted employees, soft-deleted positions, inactive positions, and soft-deleted employee_positions and never returns nip or nuptk', async () => {
    const deletedAt = new Date('2026-01-01T00:00:00.000Z')
    const dirtyRow = {
      employeeId: 'emp-live',
      userId: 'user-live',
      positionName: 'Kepala Madrasah',
      categoryCode: 'LEADERSHIP',
      isPrimary: false,
      nip: '198001012005011001',
      nuptk: '1234567890123456',
    }

    const useCase = new GetEmployeePublicSummaryUseCase(
      makePort({
        totalEmployees: 1,
        positions: [
          dirtyRow,
          {
            employeeId: 'emp-deleted',
            userId: 'user-deleted-emp',
            positionName: 'Wakamad Kurikulum',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
            employeeDeletedAt: deletedAt,
          },
          {
            employeeId: 'emp-pos-deleted',
            userId: 'user-deleted-pos',
            positionName: 'Guru',
            categoryCode: 'EDUCATOR',
            isPrimary: true,
            positionDeletedAt: deletedAt,
          },
          {
            employeeId: 'emp-pos-inactive',
            userId: 'user-inactive-pos',
            positionName: 'Operator',
            categoryCode: 'EDUCATION_STAFF',
            isPrimary: true,
            positionIsActive: false,
          },
          {
            employeeId: 'emp-link-deleted',
            userId: 'user-deleted-link',
            positionName: 'Guru',
            categoryCode: 'EDUCATOR',
            isPrimary: true,
            deletedAt,
          },
          {
            employeeId: 'emp-cat-deleted',
            userId: 'user-deleted-cat',
            positionName: 'Bendahara',
            categoryCode: 'EDUCATION_STAFF',
            isPrimary: true,
            categoryDeletedAt: deletedAt,
          },
        ],
      }),
    )

    const result = await useCase.execute()

    expect(result).toEqual({
      totalEmployees: 1,
      teacherCount: 0,
      staffCount: 0,
      leadership: [{ userId: 'user-live', positionName: 'Kepala Madrasah' }],
    })
    expect(result).not.toHaveProperty('nip')
    expect(result).not.toHaveProperty('nuptk')
    expect(Object.keys(result.leadership[0])).toEqual([
      'userId',
      'positionName',
    ])
  })

  it('returns zero counts and empty leadership when there are no active employees or positions', async () => {
    const useCase = new GetEmployeePublicSummaryUseCase(
      makePort({
        totalEmployees: 0,
        positions: [],
      }),
    )

    await expect(useCase.execute()).resolves.toEqual({
      totalEmployees: 0,
      teacherCount: 0,
      staffCount: 0,
      leadership: [],
    })
  })
})
