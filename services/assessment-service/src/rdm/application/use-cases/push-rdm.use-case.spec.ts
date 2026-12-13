import { ConflictException, ForbiddenException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { IAssessmentItemRepository } from '../../../assessment/domain/repositories/assessment-item.repository.js'
import { IGradingScopeReadPort } from '../../../assessment/domain/repositories/grading-scope-read.port.js'
import {
  IScoreSubmissionRepository,
  type ScoreSubmission,
  type SubmittedScoreRow,
} from '../../../assessment/domain/repositories/score-submission.repository.js'
import { IStudentScoreRepository } from '../../../assessment/domain/repositories/student-score.repository.js'
import { toReportCardRows } from '../../../assessment/infrastructure/persistence/prisma/submission-rows.js'
import {
  IAcademicLookupPort,
  type TeachingAssignmentDetail,
} from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import {
  IEnrollmentLookupPort,
  type EnrollmentSummary,
} from '../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IRdmAccountRepository } from '../../domain/rdm-account.repository.js'
import {
  RdmGateway,
  RdmGatewayError,
  type RdmReportRow,
  type RdmRows,
  type RdmSession,
  type RdmTemplateKind,
} from '../../domain/rdm-gateway.js'
import { IRdmPushLock } from '../../domain/rdm-push-lock.js'
import {
  IRdmPushRepository,
  type RdmPushRecordInput,
} from '../../domain/rdm-push.repository.js'
import { IRdmSettingRepository } from '../../domain/rdm-setting.js'
import { RdmCredentialCipher } from '../../infrastructure/rdm-credential-cipher.js'
import { readRdmTemplateRows } from '../../infrastructure/rdm-template-patcher.js'
import {
  FakeRdmGateway,
  InMemoryRdmAccountRepository,
} from '../../testing/rdm-fakes.js'
import {
  buildRdmTemplateFixture,
  type RdmFixtureStudent,
} from '../../testing/rdm-template.fixture.js'
import { RdmConfig } from '../rdm-config.js'
import { PushRdmUseCase, RDM_RESEND_MESSAGE } from './push-rdm.use-case.js'

const TA_ID = 'ta-ixa-inf'
const TEACHER_USER = 'teacher-user'
const cipher = new RdmCredentialCipher(Buffer.alloc(32, 7).toString('base64'))

const detail: TeachingAssignmentDetail = {
  id: TA_ID,
  employeeId: 'employee-1',
  classroomId: 'classroom-ixa',
  subjectId: 'subject-inf',
  semesterId: 'semester-1',
  subjectCode: 'INF',
  subjectName: 'Informatika',
  classroomCode: 'IXA',
  classroomName: 'IX-A',
  classroomGradeId: 'grade-9',
  classroomAcademicYearId: 'ay-2026',
  passingScore: 70,
  employeeUserId: TEACHER_USER,
}

const enrollment = (
  id: string,
  nis: string,
  name: string,
): EnrollmentSummary => ({
  id,
  studentId: `student-${id}`,
  classroomId: detail.classroomId,
  semesterId: detail.semesterId,
  status: 'ACTIVE',
  studentUserId: `user-${id}`,
  studentNis: nis,
  studentNisn: `00${nis}`,
  studentName: name,
})

const ENROLLMENTS = [
  enrollment('e-1', '1001', 'Ahmad'),
  enrollment('e-2', '1002', 'Budi'),
]

const STUDENTS: RdmFixtureStudent[] = [
  { nis: '1001', nisn: '001001', name: 'Ahmad' },
  { nis: '1002', nisn: '001002', name: 'Budi' },
]

const row = (
  enrollmentId: string,
  itemId: string,
  type: AssessmentType,
  score: number,
): SubmittedScoreRow => ({
  enrollmentId,
  assessmentItemId: itemId,
  score,
  originalScore: null,
  adjusted: false,
  note: null,
  item: {
    name: itemId === 'daily-1' ? 'Harian 1' : 'ASAS',
    type,
    weight: 1,
    maxScore: 100,
    isFinalOverride: false,
    material: itemId === 'daily-1' ? 'Literasi Digital' : null,
  },
})

const manualFinal = (
  enrollmentId: string,
  score: number,
): SubmittedScoreRow => ({
  enrollmentId,
  assessmentItemId: 'manual-final',
  score,
  originalScore: null,
  adjusted: false,
  note: null,
  item: {
    name: 'Nilai Akhir Manual',
    type: AssessmentType.FINAL,
    weight: 1,
    maxScore: 100,
    isFinalOverride: true,
    material: null,
  },
})

const SNAPSHOT: ScoreSubmission = {
  id: 'submission-1',
  teachingAssignmentId: TA_ID,
  submittedById: TEACHER_USER,
  submittedAt: new Date('2026-12-11T06:48:00Z'),
  weights: [
    { type: AssessmentType.DAILY, weight: 60 },
    { type: AssessmentType.FINAL, weight: 40 },
  ],
  rows: [
    row('e-1', 'daily-1', AssessmentType.DAILY, 90),
    row('e-1', 'final-1', AssessmentType.FINAL, 80),
    row('e-2', 'daily-1', AssessmentType.DAILY, 70),
    row('e-2', 'final-1', AssessmentType.FINAL, 60),
  ],
}

const rdmRow = (
  studentId: string,
  nis: string,
  score: string,
): RdmReportRow => ({
  studentId,
  nis,
  nisn: `00${nis}`,
  score,
  predicate: '',
  description: 'Menunjukkan penguasaan yang baik dalam Literasi Digital',
  guidanceDescription: '',
})

class FakeSession implements RdmSession {
  readonly calls: string[] = []
  readonly uploads: { kind: RdmTemplateKind; file: Buffer }[] = []
  sentRows: RdmReportRow[] | null = null
  keptRows: RdmReportRow[] | null = null
  sent = false
  templateStudents = STUDENTS
  after: RdmReportRow[] = [
    rdmRow('s-1', '1001', '86'),
    rdmRow('s-2', '1002', '66'),
  ]
  rejected = 0
  stored = 2
  weights = { summative: 60, final: 40 }
  readonly savedWeights: { summative: number; final: number }[] = []

  classes() {
    this.calls.push('classes')
    return Promise.resolve([
      {
        rdmClassId: 'kelas-ixa',
        className: 'IX.A',
        subjectName: 'Informatika',
      },
      {
        rdmClassId: 'kelas-ixb',
        className: 'IX.B',
        subjectName: 'Informatika',
      },
    ])
  }

  template(kind: RdmTemplateKind) {
    this.calls.push(`template:${kind}`)
    return buildRdmTemplateFixture(kind, this.templateStudents, 3)
  }

  importWorkbook(kind: RdmTemplateKind, _rdmClassId: string, file: Buffer) {
    this.calls.push(`import:${kind}`)
    this.uploads.push({ kind, file })
    return Promise.resolve({
      imported: this.stored,
      rejected: this.rejected,
      duplicates: 0,
    })
  }

  rows(): Promise<RdmRows> {
    this.calls.push('rows')
    if (this.calls.includes('send')) {
      return Promise.resolve({
        weights: this.weights,
        sent: true,
        rows: this.keptRows ?? this.sentRows ?? [],
      })
    }
    const uploaded = this.calls.includes('import:sas')
    return Promise.resolve({
      weights: this.weights,
      sent: uploaded ? false : this.sent,
      rows: uploaded
        ? this.after
        : this.after.map((r) => ({ ...r, score: '0' })),
    })
  }

  send(_rdmClassId: string, rows: RdmReportRow[]) {
    this.calls.push('send')
    this.sentRows = rows
    return Promise.resolve()
  }

  saveWeights(
    _rdmClassId: string,
    weights: { summative: number; final: number },
  ) {
    this.calls.push('weights')
    this.savedWeights.push(weights)
    this.weights = weights
    return Promise.resolve()
  }

  cancelSend() {
    this.calls.push('cancel')
    return Promise.resolve()
  }
}

async function setup(
  options: {
    snapshot?: ScoreSubmission | null
    live?: 'same' | 'changed'
    busy?: boolean
    teaches?: boolean
    rosterWithoutNis?: boolean
    login?: () => Promise<RdmSession>
  } = {},
) {
  const session = new FakeSession()
  const gateway = new FakeRdmGateway(
    options.login ?? (() => Promise.resolve(session)),
  )
  const accounts = new InMemoryRdmAccountRepository()
  await accounts.upsert(
    TEACHER_USER,
    'guru.inf',
    cipher.encrypt('rahasia'),
    new Date(),
  )
  const pushes: RdmPushRecordInput[] = []
  const snapshot = options.snapshot === undefined ? SNAPSHOT : options.snapshot
  const module = await Test.createTestingModule({
    providers: [
      PushRdmUseCase,
      { provide: RdmConfig, useValue: new RdmConfig('http://web', cipher) },
      {
        provide: IRdmPushLock,
        useValue: {
          run: <T>(fn: () => Promise<T>) =>
            options.busy
              ? Promise.reject(
                  new ConflictException('Pengiriman ke RDM sedang berjalan'),
                )
              : fn(),
        },
      },
      {
        provide: IRdmPushRepository,
        useValue: {
          record: (input: RdmPushRecordInput) => {
            pushes.push(input)
            return Promise.resolve()
          },
        },
      },
      { provide: IRdmAccountRepository, useValue: accounts },
      { provide: RdmGateway, useValue: gateway },
      {
        provide: IScoreSubmissionRepository,
        useValue: {
          latestFor: () =>
            Promise.resolve(new Map(snapshot ? [[TA_ID, snapshot]] : [])),
        },
      },
      {
        provide: IAcademicLookupPort,
        useValue: {
          listTeachingAssignments: () => Promise.resolve([detail]),
          findSetting: () => Promise.resolve(null),
        },
      },
      {
        provide: IEnrollmentLookupPort,
        useValue: {
          search: () =>
            Promise.resolve(
              options.rosterWithoutNis
                ? ENROLLMENTS.map((e) => ({ ...e, studentNis: null }))
                : ENROLLMENTS,
            ),
        },
      },
      {
        provide: IAssessmentItemRepository,
        useValue: {
          findAllByTeachingAssignment: () =>
            Promise.resolve([
              { id: 'daily-1', kktp: 75 },
              { id: 'final-1', kktp: null },
            ]),
        },
      },
      {
        provide: IRdmSettingRepository,
        useValue: {
          get: () =>
            Promise.resolve({
              sumatifTypes: [AssessmentType.DAILY],
              sasType: AssessmentType.FINAL,
            }),
        },
      },
      {
        provide: IStudentScoreRepository,
        useValue: {
          findLiveForReportCard: (enrollmentId: string) => {
            const rows = toReportCardRows(SNAPSHOT, enrollmentId, detail)
            return Promise.resolve(
              options.live === 'changed'
                ? rows.map((r) => ({ ...r, score: (r.score ?? 0) + 1 }))
                : rows,
            )
          },
        },
      },
      {
        provide: IEmployeeIdentityReadPort,
        useValue: {
          findEmployeeIdByUserId: () => Promise.resolve('employee-1'),
        },
      },
      {
        provide: IGradingScopeReadPort,
        useValue: {
          teachesTeachingAssignment: () =>
            Promise.resolve(options.teaches ?? true),
        },
      },
    ],
  }).compile()
  return {
    useCase: module.get(PushRdmUseCase),
    session,
    gateway,
    accounts,
    pushes,
  }
}

const input = (confirmResend = false) => ({
  userId: TEACHER_USER,
  teachingAssignmentId: TA_ID,
  confirmResend,
  actingAs: 'teacher' as const,
})

describe('PushRdmUseCase', () => {
  it('pushes IX-A snapshot and sends the RDM rows', async () => {
    const { useCase, session, gateway, pushes } = await setup()

    const result = await useCase.execute(input())

    expect(result).toMatchObject({
      status: 'SUCCESS',
      step: null,
      written: 2,
      unsentChanges: false,
      differences: [],
    })
    expect(gateway.logins).toEqual([
      { username: 'guru.inf', password: 'rahasia' },
    ])
    expect(session.calls).toEqual([
      'classes',
      'rows',
      'template:sumatif',
      'template:sas',
      'import:sumatif',
      'import:sas',
      'rows',
      'send',
    ])
    expect(session.sentRows).toEqual(session.after)
    expect(pushes).toEqual([
      expect.objectContaining({
        teachingAssignmentId: TA_ID,
        pushedById: TEACHER_USER,
        status: 'SUCCESS',
        written: 2,
      }),
    ])
    const sumatif = await readRdmTemplateRows(session.uploads[0].file)
    expect(sumatif.sheetNames.length).toBeGreaterThan(0)
  })

  it('writes the item KKTP or the passing score so C5 is never empty', async () => {
    const { useCase, session } = await setup()

    await useCase.execute(input())

    const ExcelJS = (await import('exceljs')).default
    const kktpOf = async (file: Buffer) => {
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(
        file as unknown as Parameters<typeof workbook.xlsx.load>[0],
      )
      return workbook.worksheets[0].getCell('C5').value
    }
    expect(await kktpOf(session.uploads[0].file)).toBe(75)
    expect(await kktpOf(session.uploads[1].file)).toBe(70)
  })

  it('stops before upload when a snapshot student is unmatched', async () => {
    const { useCase, session, pushes } = await setup()
    session.templateStudents = [STUDENTS[0]]

    const result = await useCase.execute(input())

    expect(result.status).toBe('FAILED')
    expect(result.step).toBe('match')
    expect(result.message).toContain('Budi')
    expect(session.uploads).toEqual([])
    expect(pushes[0]).toMatchObject({ status: 'FAILED', step: 'match' })
  })

  it('refuses resend without confirmation', async () => {
    const { useCase, session, pushes } = await setup()
    session.sent = true

    await expect(useCase.execute(input())).rejects.toThrow(
      new ConflictException(RDM_RESEND_MESSAGE),
    )
    expect(session.calls).not.toContain('cancel')
    expect(pushes).toEqual([])
  })

  it('cancels then resends when confirmed', async () => {
    const { useCase, session } = await setup()
    session.sent = true

    const result = await useCase.execute(input(true))

    expect(result.status).toBe('SUCCESS')
    expect(session.calls.slice(0, 3)).toEqual(['classes', 'rows', 'cancel'])
    expect(session.calls.at(-1)).toBe('send')
  })

  it('stops before sending when the report score differs', async () => {
    const { useCase, session } = await setup()
    session.after = [rdmRow('s-1', '1001', '86'), rdmRow('s-2', '1002', '65')]

    const result = await useCase.execute(input())

    expect(result).toMatchObject({
      status: 'FAILED',
      step: 'compare',
      differences: [{ studentName: 'Budi', app: 66, rdm: 65 }],
    })
    expect(session.calls).not.toContain('send')
  })

  it('compares students matched by NISN when the app has no NIS', async () => {
    const { useCase, session } = await setup({ rosterWithoutNis: true })
    session.after = [rdmRow('s-1', '1001', '86'), rdmRow('s-2', '1002', '35')]

    const result = await useCase.execute(input())

    expect(result).toMatchObject({
      status: 'FAILED',
      step: 'compare',
      differences: [{ studentName: 'Budi', app: 66, rdm: 35 }],
    })
    expect(session.calls).not.toContain('send')
  })

  it('stops before sending when a student has no report row in RDM', async () => {
    const { useCase, session } = await setup()
    session.after = [rdmRow('s-1', '1001', '86')]

    const result = await useCase.execute(input())

    expect(result).toMatchObject({ status: 'FAILED', step: 'compare' })
    expect(result.message).toContain('Budi')
    expect(session.calls).not.toContain('send')
  })

  it('sets the RDM class weights to the app weights before upload', async () => {
    const { useCase, session } = await setup()
    session.weights = { summative: 50, final: 50 }

    const result = await useCase.execute(input())

    expect(result.status).toBe('SUCCESS')
    expect(session.savedWeights).toEqual([{ summative: 60, final: 40 }])
    expect(session.calls.slice(0, 4)).toEqual([
      'classes',
      'rows',
      'weights',
      'template:sumatif',
    ])
  })

  it('changes no RDM weights before an unconfirmed resend', async () => {
    const { useCase, session } = await setup()
    session.weights = { summative: 50, final: 50 }
    session.sent = true

    await expect(useCase.execute(input())).rejects.toThrow(ConflictException)
    expect(session.savedWeights).toEqual([])
  })

  it('keeps RDM weights in the same proportion', async () => {
    const { useCase, session } = await setup()
    session.weights = { summative: 3, final: 2 }

    await useCase.execute(input())

    expect(session.savedWeights).toEqual([])
  })

  it('stops at import when RDM rejects rows', async () => {
    const { useCase, session } = await setup()
    session.rejected = 1

    const result = await useCase.execute(input())

    expect(result).toMatchObject({ status: 'FAILED', step: 'import' })
    expect(session.calls).not.toContain('import:sas')
  })

  it('stops at import when RDM stores fewer sheets than uploaded', async () => {
    const { useCase, session } = await setup()
    session.stored = 0

    const result = await useCase.execute(input())

    expect(result).toMatchObject({ status: 'FAILED', step: 'import' })
    expect(session.calls).not.toContain('import:sas')
  })

  it('leaves the manual final score out of the RDM templates and sends it as the report score', async () => {
    const { useCase, session } = await setup({
      snapshot: {
        ...SNAPSHOT,
        rows: [...SNAPSHOT.rows, manualFinal('e-2', 90)],
      },
    })

    const result = await useCase.execute(input())

    expect(result.status).toBe('SUCCESS')
    expect(session.sentRows?.map((r) => [r.nis, r.score])).toEqual([
      ['1001', '86'],
      ['1002', '90'],
    ])
  })

  it('fails when RDM does not keep the manual final score', async () => {
    const { useCase, session } = await setup({
      snapshot: {
        ...SNAPSHOT,
        rows: [...SNAPSHOT.rows, manualFinal('e-2', 90)],
      },
    })
    session.keptRows = session.after

    const result = await useCase.execute(input())

    expect(result).toMatchObject({ status: 'FAILED', step: 'send' })
    expect(result.message).toContain('Budi')
  })

  it('reports unsent live changes', async () => {
    const { useCase } = await setup({ live: 'changed' })

    const result = await useCase.execute(input())

    expect(result).toMatchObject({ status: 'SUCCESS', unsentChanges: true })
  })

  it('skips without snapshot', async () => {
    const { useCase, gateway, pushes } = await setup({ snapshot: null })

    const result = await useCase.execute(input())

    expect(result).toMatchObject({
      status: 'SKIPPED',
      step: 'snapshot',
      message: 'Belum ada nilai yang dikirim ke wali kelas',
    })
    expect(gateway.logins).toEqual([])
    expect(pushes[0]).toMatchObject({ status: 'SKIPPED' })
  })

  it('marks the account unverified when RDM refuses the login', async () => {
    const { useCase, accounts, pushes } = await setup({
      login: () =>
        Promise.reject(
          new RdmGatewayError(
            'login',
            'Username dan password tidak sesuai.',
            true,
          ),
        ),
    })

    const result = await useCase.execute(input())

    expect(result).toMatchObject({
      status: 'FAILED',
      step: 'login',
      message: 'Username dan password tidak sesuai.',
    })
    expect((await accounts.findByUser(TEACHER_USER))?.verifiedAt).toBeNull()
    expect(pushes[0]).toMatchObject({ status: 'FAILED', step: 'login' })
  })

  it('skips without a second login once the account is unverified', async () => {
    const { useCase, gateway } = await setup({
      login: () =>
        Promise.reject(
          new RdmGatewayError(
            'login',
            'Username dan password tidak sesuai.',
            true,
          ),
        ),
    })

    await useCase.execute(input())
    const second = await useCase.execute({ ...input(), actingAs: 'operator' })

    expect(second).toMatchObject({ status: 'SKIPPED', step: 'login' })
    expect(gateway.logins).toHaveLength(1)
  })

  it('refuses a teacher outside the teaching assignment', async () => {
    const { useCase, gateway } = await setup({ teaches: false })

    await expect(useCase.execute(input())).rejects.toThrow(ForbiddenException)
    expect(gateway.logins).toEqual([])
  })

  it('lets the operator push without teaching the class', async () => {
    const { useCase } = await setup({ teaches: false })

    const result = await useCase.execute({ ...input(), actingAs: 'operator' })

    expect(result.status).toBe('SUCCESS')
  })

  it('answers 409 while another push runs', async () => {
    const { useCase, gateway } = await setup({ busy: true })

    await expect(useCase.execute(input())).rejects.toThrow(ConflictException)
    expect(gateway.logins).toEqual([])
  })
})
