import { Test, TestingModule } from '@nestjs/testing'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { ListRdmPushStatusUseCase } from '../../application/use-cases/list-rdm-push-status.use-case.js'
import { PushRdmAllUseCase } from '../../application/use-cases/push-rdm-all.use-case.js'
import { PushRdmUseCase } from '../../application/use-cases/push-rdm.use-case.js'
import { PushRdmAllDto } from './dto/request/push-rdm-all.dto.js'
import { PushRdmDto } from './dto/request/push-rdm.dto.js'
import { RdmPushController } from './rdm-push.controller.js'

describe('RdmPushController', () => {
  let controller: RdmPushController
  const pushUseCase = { execute: vi.fn() }
  const allUseCase = { start: vi.fn() }
  const statusUseCase = { execute: vi.fn() }
  const user = { id: 'u1' } as AuthenticatedUser
  const TA = '6f0c1d52-3c1e-4d3b-9a55-0d4f6b7f2a11'

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RdmPushController],
      providers: [
        { provide: PushRdmUseCase, useValue: pushUseCase },
        { provide: PushRdmAllUseCase, useValue: allUseCase },
        { provide: ListRdmPushStatusUseCase, useValue: statusUseCase },
      ],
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

  it('starts a bulk push as the operator and answers the batch id', () => {
    allUseCase.start.mockReturnValue({ batchId: 'batch-1' })

    expect(
      controller.pushAll(user, { semesterId: TA, confirmResend: true }),
    ).toEqual({ batchId: 'batch-1' })
    expect(allUseCase.start).toHaveBeenCalledWith({
      userId: 'u1',
      semesterId: TA,
      confirmResend: true,
    })
  })

  it('serializes push status dates', async () => {
    const at = new Date('2026-12-12T09:00:00Z')
    statusUseCase.execute.mockResolvedValue([
      {
        teachingAssignmentId: TA,
        className: 'IX-A',
        subjectName: 'Informatika',
        teacherName: 'Noval',
        accountVerified: true,
        hasSnapshot: true,
        lastPush: {
          status: 'SUCCESS',
          step: null,
          message: 'Nilai terkirim ke RDM',
          batchId: null,
          createdAt: at,
        },
      },
    ])

    const rows = await controller.status({ semesterId: TA })

    expect(rows[0].lastPush?.createdAt).toBe(at.toISOString())
    expect(statusUseCase.execute).toHaveBeenCalledWith(TA)
  })

  it('requires a semester for the bulk push', async () => {
    const errors = await validate(plainToInstance(PushRdmAllDto, {}))
    expect(errors.map((error) => error.property).sort()).toEqual([
      'confirmResend',
      'semesterId',
    ])
  })
})
