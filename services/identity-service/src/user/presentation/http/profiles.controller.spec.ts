import { ConfigService } from '@nestjs/config'
import { Test, TestingModule } from '@nestjs/testing'
import { UserGender } from '@mts241alikhlash/nest-core/domain'
import { BatchProfileLookupDto } from './dto/request/batch-profile-lookup.dto.js'
import { GetProfilesByIdsUseCase } from '../../application/use-cases/get-profiles-by-ids/get-profiles-by-ids.use-case.js'
import { IUserRepository } from '../../domain/repositories/user.repository.js'
import { ProfilesController } from './profiles.controller.js'

describe('ProfilesController', () => {
  let controller: ProfilesController

  const mockGetProfilesByIdsUseCase = { execute: vi.fn() }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProfilesController],
      providers: [
        { provide: IUserRepository, useValue: {} },
        {
          provide: GetProfilesByIdsUseCase,
          useValue: mockGetProfilesByIdsUseCase,
        },
        { provide: ConfigService, useValue: { get: vi.fn() } },
      ],
    }).compile()

    controller = module.get<ProfilesController>(ProfilesController)
    vi.clearAllMocks()
  })

  it('should be defined', () => {
    expect(controller).toBeDefined()
  })

  describe('batch', () => {
    it('delegates to GetProfilesByIdsUseCase with the requested ids and wraps the result', async () => {
      const dto: BatchProfileLookupDto = { userIds: ['user-1', 'user-2'] }
      const profiles = [
        {
          userId: 'user-1',
          identifier: 'guru001',
          isActive: true,
          name: 'Ahmad Fauzi',
          gender: UserGender.MALE,
          nik: '3578012345678901',
          avatarStorageKey: null,
        },
      ]
      mockGetProfilesByIdsUseCase.execute.mockResolvedValue(profiles)

      const result = await controller.batch(dto)

      expect(mockGetProfilesByIdsUseCase.execute).toHaveBeenCalledWith([
        'user-1',
        'user-2',
      ])
      expect(result).toEqual({ data: profiles })
    })
  })
})

describe('ProfilesController by role', () => {
  it('lists the active accounts holding a role', async () => {
    const findUserIdsByRole = vi.fn().mockResolvedValue(['u1'])
    const controller = new ProfilesController(
      {} as never,
      { findUserIdsByRole } as never,
    )

    await expect(controller.byRole('PRINCIPAL')).resolves.toEqual({
      data: ['u1'],
    })
    expect(findUserIdsByRole).toHaveBeenCalledWith('PRINCIPAL')
  })
})
