import { Test, TestingModule } from '@nestjs/testing'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { PushRdmUseCase } from '../../application/use-cases/push-rdm.use-case.js'
import { PushRdmDto } from './dto/request/push-rdm.dto.js'
import { RdmPushController } from './rdm-push.controller.js'

describe('RdmPushController', () => {
  let controller: RdmPushController
  const pushUseCase = { execute: vi.fn() }
  const user = { id: 'u1' } as AuthenticatedUser
  const TA = '6f0c1d52-3c1e-4d3b-9a55-0d4f6b7f2a11'

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RdmPushController],
      providers: [{ provide: PushRdmUseCase, useValue: pushUseCase }],
    }).compile()
    controller = module.get(RdmPushController)
    vi.clearAllMocks()
  })

  it('pushes as the calling teacher without resend by default', async () => {
    const result = {
      status: 'SUCCESS',
      step: null,
      message: 'Nilai terkirim ke RDM',
      written: 27,
      unsentChanges: false,
      differences: [],
    }
    pushUseCase.execute.mockResolvedValue(result)

    expect(await controller.push(user, TA, {})).toEqual(result)
    expect(pushUseCase.execute).toHaveBeenCalledWith({
      userId: 'u1',
      teachingAssignmentId: TA,
      confirmResend: false,
      actingAs: 'teacher',
    })
  })

  it('rejects a non-boolean confirmResend', async () => {
    const errors = await validate(
      plainToInstance(PushRdmDto, { confirmResend: 'ya' }),
    )
    expect(errors.map((error) => error.property)).toEqual(['confirmResend'])
  })
})
