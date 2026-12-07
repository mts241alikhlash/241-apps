import 'reflect-metadata'
import { IS_PUBLIC_KEY } from '@mts241alikhlash/nest-core/decorators'
import type { GetEmployeePublicSummaryUseCase } from '../../application/use-cases/get-employee-public-summary/get-employee-public-summary.use-case.js'
import type { IEmployeeIdentityReadPort } from '../../domain/repositories/employee-identity-read.port.js'
import { ProvisioningTokenGuard } from '../../guards/provisioning-token.guard.js'
import { EmployeeInternalController } from './employee-internal.controller.js'

describe('EmployeeInternalController', () => {
  it('marks the controller public, skips throttling, and protects it with ProvisioningTokenGuard', () => {
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, EmployeeInternalController)).toBe(
      true,
    )
    expect(
      Reflect.getMetadata('__guards__', EmployeeInternalController),
    ).toContain(ProvisioningTokenGuard)
    expect(
      Reflect.getMetadata('THROTTLER:SKIPdefault', EmployeeInternalController),
    ).toBe(true)
  })

  it('returns public summary mapped through EmployeePublicSummaryResponseDto.fromDomain', async () => {
    const execute = vi.fn().mockResolvedValue({
      totalEmployees: 12,
      teacherCount: 8,
      staffCount: 4,
      leadership: [
        { userId: 'user-1', positionName: 'Kepala Madrasah' },
        { userId: 'user-2', positionName: 'Wakamad Kurikulum' },
      ],
    })

    const controller = new EmployeeInternalController(
      {} as unknown as IEmployeeIdentityReadPort,
      { execute } as unknown as GetEmployeePublicSummaryUseCase,
    )

    await expect(controller.publicSummary()).resolves.toEqual({
      data: {
        totalEmployees: 12,
        teacherCount: 8,
        staffCount: 4,
        leadership: [
          { userId: 'user-1', positionName: 'Kepala Madrasah' },
          { userId: 'user-2', positionName: 'Wakamad Kurikulum' },
        ],
      },
    })
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it('returns employee directory mapped through EmployeeDirectoryListResponseDto', async () => {
    const listDirectory = vi.fn().mockResolvedValue([
      {
        id: 'emp-1',
        userId: 'user-1',
        nip: '19800101',
        positions: ['Kepala Madrasah', 'Guru Matematika'],
      },
      {
        id: 'emp-2',
        userId: 'user-2',
        nip: null,
        positions: [],
      },
    ])

    const controller = new EmployeeInternalController(
      { listDirectory } as unknown as IEmployeeIdentityReadPort,
      {} as unknown as GetEmployeePublicSummaryUseCase,
    )

    await expect(controller.directory()).resolves.toEqual({
      data: [
        {
          id: 'emp-1',
          userId: 'user-1',
          nip: '19800101',
          positions: ['Kepala Madrasah', 'Guru Matematika'],
        },
        {
          id: 'emp-2',
          userId: 'user-2',
          nip: null,
          positions: [],
        },
      ],
    })
    expect(listDirectory).toHaveBeenCalledTimes(1)
  })
})
