import { Test, TestingModule } from '@nestjs/testing'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { GetRdmAccountUseCase } from '../../application/use-cases/get-rdm-account.use-case.js'
import { SaveRdmAccountUseCase } from '../../application/use-cases/save-rdm-account.use-case.js'
import { RdmAccountController } from './rdm-account.controller.js'

describe('RdmAccountController', () => {
  let controller: RdmAccountController
  const getUseCase = { execute: vi.fn() }
  const saveUseCase = { execute: vi.fn() }
  const user = { id: 'u1' } as AuthenticatedUser

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RdmAccountController],
      providers: [
        { provide: GetRdmAccountUseCase, useValue: getUseCase },
        { provide: SaveRdmAccountUseCase, useValue: saveUseCase },
      ],
    }).compile()
    controller = module.get(RdmAccountController)
    vi.clearAllMocks()
  })

  it('returns the caller account without a password', async () => {
    const at = new Date('2026-12-12T08:00:00Z')
    getUseCase.execute.mockResolvedValue({
      configured: true,
      username: 'guru1',
      verifiedAt: at,
    })
    expect(await controller.get(user)).toEqual({
      configured: true,
      username: 'guru1',
      verifiedAt: at.toISOString(),
    })
    expect(getUseCase.execute).toHaveBeenCalledWith('u1')
  })

  it('saves for the caller only', async () => {
    saveUseCase.execute.mockResolvedValue({
      configured: true,
      username: 'guru1',
      verifiedAt: null,
    })
    await controller.save(user, { username: 'guru1', password: 'p' })
    expect(saveUseCase.execute).toHaveBeenCalledWith({
      userId: 'u1',
      username: 'guru1',
      password: 'p',
    })
  })
})
