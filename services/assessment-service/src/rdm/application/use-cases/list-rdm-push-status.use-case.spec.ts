import { Test } from '@nestjs/testing'
import { IScoreSubmissionRepository } from '../../../assessment/domain/repositories/score-submission.repository.js'
import {
  IAcademicLookupPort,
  type TeachingAssignmentDetail,
} from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IProfileLookupPort } from '../../../platform/profile-lookup/profile-lookup.port.js'
import { IRdmAccountRepository } from '../../domain/rdm-account.repository.js'
import {
  IRdmPushRepository,
  type RdmPushRecord,
} from '../../domain/rdm-push.repository.js'
import { InMemoryRdmAccountRepository } from '../../testing/rdm-fakes.js'
import { ListRdmPushStatusUseCase } from './list-rdm-push-status.use-case.js'

const ta = (id: string, classroomName: string, userId: string | null) =>
  ({
    id,
    employeeId: `employee-${id}`,
    classroomId: `classroom-${id}`,
    subjectId: 'subject-inf',
    semesterId: 'semester-1',
    subjectCode: 'INF',
    subjectName: 'Informatika',
    classroomCode: classroomName,
    classroomName,
    classroomGradeId: 'grade-9',
    classroomAcademicYearId: 'ay-2026',
    passingScore: 70,
    employeeUserId: userId,
  }) satisfies TeachingAssignmentDetail

describe('ListRdmPushStatusUseCase', () => {
  it('lists each class-subject with snapshot, account and last push', async () => {
    const accounts = new InMemoryRdmAccountRepository()
    await accounts.upsert('user-a', 'guru.a', 'ct', new Date())
    await accounts.upsert('user-b', 'guru.b', 'ct', new Date())
    await accounts.markUnverified('user-b')
    const lastPush: RdmPushRecord = {
      teachingAssignmentId: 'ta-a',
      pushedById: 'user-a',
      batchId: 'batch-1',
      status: 'SUCCESS',
      step: null,
      message: 'Nilai terkirim ke RDM',
      written: 27,
      createdAt: new Date('2026-12-12T09:00:00Z'),
    }
    const module = await Test.createTestingModule({
      providers: [
        ListRdmPushStatusUseCase,
        { provide: IRdmAccountRepository, useValue: accounts },
        {
          provide: IAcademicLookupPort,
          useValue: {
            listTeachingAssignments: () =>
              Promise.resolve([
                ta('ta-b', 'IX-B', 'user-b'),
                ta('ta-a', 'IX-A', 'user-a'),
                ta('ta-c', 'IX-C', null),
              ]),
          },
        },
        {
          provide: IRdmPushRepository,
          useValue: {
            candidateTeachingAssignmentIds: () =>
              Promise.resolve(['ta-a', 'ta-b', 'ta-c']),
            latestFor: () => Promise.resolve(new Map([['ta-a', lastPush]])),
          },
        },
        {
          provide: IScoreSubmissionRepository,
          useValue: {
            latestFor: () => Promise.resolve(new Map([['ta-a', {}]])),
          },
        },
        {
          provide: IProfileLookupPort,
          useValue: {
            findByUserIds: () =>
              Promise.resolve([
                { userId: 'user-a', name: 'Noval' },
                { userId: 'user-b', name: 'Putri' },
              ]),
          },
        },
      ],
    }).compile()

    const rows = await module
      .get(ListRdmPushStatusUseCase)
      .execute('semester-1')

    expect(rows).toEqual([
      {
        teachingAssignmentId: 'ta-a',
        className: 'IX-A',
        subjectName: 'Informatika',
        teacherName: 'Noval',
        accountVerified: true,
        hasSnapshot: true,
        lastPush: {
          status: 'SUCCESS',
          step: null,
          message: 'Nilai terkirim ke RDM',
          batchId: 'batch-1',
          createdAt: lastPush.createdAt,
        },
      },
      expect.objectContaining({
        teachingAssignmentId: 'ta-b',
        teacherName: 'Putri',
        accountVerified: false,
        hasSnapshot: false,
        lastPush: null,
      }),
      expect.objectContaining({
        teachingAssignmentId: 'ta-c',
        teacherName: null,
        accountVerified: false,
      }),
    ])
  })
})
