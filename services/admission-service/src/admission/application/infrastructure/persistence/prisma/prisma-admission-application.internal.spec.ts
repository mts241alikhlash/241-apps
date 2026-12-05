import { PrismaAdmissionApplicationRepository } from './prisma-admission-application.repository.js'
import { applicationListInclude } from './prisma-admission-application.includes.js'
import type { PrismaService } from '../../../../../core/database/prisma.service.js'
import type { IAccountProvisioningPort } from '../../../../../platform/user/index.js'
import type { IReferenceLookupPort } from '../../../../../platform/reference-lookup/reference-lookup.port.js'

describe('PrismaAdmissionApplicationRepository.findManyByUserIds', () => {
  const findMany = vi.fn().mockResolvedValue([])
  const repository = new PrismaAdmissionApplicationRepository(
    {
      admissionApplication: { findMany },
    } as unknown as PrismaService,
    {} as IAccountProvisioningPort,
    {} as IReferenceLookupPort,
  )

  beforeEach(() => vi.clearAllMocks())

  it('returns empty array without hitting prisma when userIds is empty', async () => {
    await expect(repository.findManyByUserIds([])).resolves.toEqual([])
    expect(findMany).not.toHaveBeenCalled()
  })

  it('queries active applications for the given userIds', async () => {
    await repository.findManyByUserIds(['u1', 'u2'])

    expect(findMany).toHaveBeenCalledWith({
      where: {
        userId: { in: ['u1', 'u2'] },
        deletedAt: null,
      },
      include: applicationListInclude,
      orderBy: { createdAt: 'desc' },
    })
  })
})
