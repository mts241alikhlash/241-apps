import { ConflictException, ServiceUnavailableException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import {
  IAcademicLookupPort,
  type TeachingAssignmentDetail,
} from '../../../platform/academic-lookup/academic-lookup.port.js'
import {
  IRdmPushRepository,
  type RdmPushRecordInput,
} from '../../domain/rdm-push.repository.js'
import { RdmCredentialCipher } from '../../infrastructure/rdm-credential-cipher.js'
import { RdmConfig } from '../rdm-config.js'
import { PushRdmAllUseCase } from './push-rdm-all.use-case.js'
import {
  PushRdmUseCase,
  RDM_RESEND_MESSAGE,
  type PushRdmInput,
  type RdmPushResult,
} from './push-rdm.use-case.js'

const cipher = new RdmCredentialCipher(Buffer.alloc(32, 3).toString('base64'))

const ta = (
  id: string,
  classroomName: string,
  semesterId = 'semester-1',
): TeachingAssignmentDetail => ({
  id,
  employeeId: `employee-${id}`,
  classroomId: `classroom-${classroomName}`,
  subjectId: 'subject-inf',
  semesterId,
  subjectCode: 'INF',
  subjectName: 'Informatika',
  classroomCode: classroomName,
  classroomName,
  classroomGradeId: 'grade-9',
  classroomAcademicYearId: 'ay-2026',
  passingScore: 70,
  employeeUserId: `user-${id}`,
})

const ok: RdmPushResult = {
  status: 'SUCCESS',
  step: null,
  message: 'Nilai terkirim ke RDM',
  written: 27,
  unsentChanges: false,
  differences: [],
}

async function setup(
  execute: (input: PushRdmInput) => Promise<RdmPushResult>,
  config = new RdmConfig('http://web', cipher),
) {
  const records: RdmPushRecordInput[] = []
  const calls: PushRdmInput[] = []
  const module = await Test.createTestingModule({
    providers: [
      PushRdmAllUseCase,
      { provide: RdmConfig, useValue: config },
      {
        provide: IAcademicLookupPort,
        useValue: {
          listTeachingAssignments: () =>
            Promise.resolve([
              ta('ta-b', 'IX-B'),
              ta('ta-old', 'IX-A', 'semester-0'),
              ta('ta-a', 'IX-A'),
            ]),
        },
      },
      {
        provide: IRdmPushRepository,
        useValue: {
          candidateTeachingAssignmentIds: () =>
            Promise.resolve(['ta-a', 'ta-b', 'ta-old']),
          record: (input: RdmPushRecordInput) => {
            records.push(input)
            return Promise.resolve()
          },
        },
      },
      {
        provide: PushRdmUseCase,
        useValue: {
          execute: (input: PushRdmInput) => {
            calls.push(input)
            return execute(input)
          },
        },
      },
    ],
  }).compile()
  return { useCase: module.get(PushRdmAllUseCase), records, calls }
}

const run = {
  userId: 'operator-1',
  semesterId: 'semester-1',
  confirmResend: false,
}

describe('PushRdmAllUseCase', () => {
  it('runs class-subjects one by one and records each', async () => {
    let running = 0
    let overlapped = false
    const { useCase, calls } = await setup(async () => {
      running += 1
      overlapped ||= running > 1
      await new Promise((resolve) => setTimeout(resolve, 1))
      running -= 1
      return ok
    })

    await useCase.run('batch-1', run)

    expect(overlapped).toBe(false)
    expect(calls).toEqual([
      {
        userId: 'operator-1',
        teachingAssignmentId: 'ta-a',
        confirmResend: false,
        actingAs: 'operator',
        batchId: 'batch-1',
      },
      expect.objectContaining({ teachingAssignmentId: 'ta-b' }),
    ])
  })

  it('records an unconfirmed resend as skipped', async () => {
    const { useCase, records } = await setup((input) =>
      input.teachingAssignmentId === 'ta-a'
        ? Promise.reject(new ConflictException(RDM_RESEND_MESSAGE))
        : Promise.resolve(ok),
    )

    await useCase.run('batch-1', run)

    expect(records).toEqual([
      {
        teachingAssignmentId: 'ta-a',
        pushedById: 'operator-1',
        batchId: 'batch-1',
        status: 'SKIPPED',
        step: null,
        message: RDM_RESEND_MESSAGE,
        written: 0,
      },
    ])
  })

  it('continues after a non-auth failure', async () => {
    const { useCase, calls, records } = await setup((input) =>
      input.teachingAssignmentId === 'ta-a'
        ? Promise.reject(new Error('boom'))
        : Promise.resolve(ok),
    )

    await useCase.run('batch-1', run)

    expect(calls.map((call) => call.teachingAssignmentId)).toEqual([
      'ta-a',
      'ta-b',
    ])
    expect(records).toEqual([
      expect.objectContaining({
        teachingAssignmentId: 'ta-a',
        status: 'FAILED',
        message: 'Pengiriman ke RDM gagal',
      }),
    ])
  })

  it('answers a batch id at once and refuses when RDM is not configured', async () => {
    const { useCase } = await setup(() => Promise.resolve(ok))
    const { batchId } = useCase.start(run)
    expect(batchId).toMatch(/^[0-9a-f-]{36}$/)

    const off = await setup(
      () => Promise.resolve(ok),
      new RdmConfig(null, null),
    )
    expect(() => off.useCase.start(run)).toThrow(ServiceUnavailableException)
  })
})
