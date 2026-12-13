import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { hasUnsentScores } from '../../../assessment/application/services/has-unsent-scores.js'
import { IAssessmentItemRepository } from '../../../assessment/domain/repositories/assessment-item.repository.js'
import { IGradingScopeReadPort } from '../../../assessment/domain/repositories/grading-scope-read.port.js'
import {
  IScoreSubmissionRepository,
  type ScoreSubmission,
} from '../../../assessment/domain/repositories/score-submission.repository.js'
import { IStudentScoreRepository } from '../../../assessment/domain/repositories/student-score.repository.js'
import { toReportCardRows } from '../../../assessment/infrastructure/persistence/prisma/submission-rows.js'
import { resolveDefaultPassingScore } from '../../../homeroom/application/services/resolve-default-passing-score.js'
import {
  IAcademicLookupPort,
  type TeachingAssignmentDetail,
} from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import {
  calculateSubjectScore,
  finalWeightsOf,
  isTypeWeighted,
} from '../../../report-card/application/services/calculate-subject-grades.js'
import { groupScoresBySubject } from '../../../report-card/application/services/group-scores-by-subject.js'
import { matchRdmClass } from '../../domain/match-rdm-class.js'
import { IRdmAccountRepository } from '../../domain/rdm-account.repository.js'
import {
  RdmGateway,
  RdmGatewayError,
  type RdmReportRow,
  type RdmSession,
  type RdmTemplateKind,
} from '../../domain/rdm-gateway.js'
import { IRdmPushLock } from '../../domain/rdm-push-lock.js'
import {
  IRdmPushRepository,
  type RdmPushStatus,
  type RdmPushStep,
} from '../../domain/rdm-push.repository.js'
import { matchStudents, type RosterStudent } from '../../domain/rdm-rules.js'
import { IRdmSettingRepository } from '../../domain/rdm-setting.js'
import type { RdmCredentialCipher } from '../../infrastructure/rdm-credential-cipher.js'
import {
  patchRdmTemplate,
  readRdmTemplateRows,
  type RdmTemplateReadResult,
} from '../../infrastructure/rdm-template-patcher.js'
import { assertTeaches } from '../assert-teaches.js'
import { planRdmSheets } from '../plan-rdm-sheets.js'
import { loadRoster } from '../rdm-assignment.helper.js'
import { RdmConfig } from '../rdm-config.js'
import { snapshotToRdmInput } from '../snapshot-to-rdm-input.js'

export const RDM_RESEND_MESSAGE =
  'Nilai sudah dikirim di RDM. Kirim ulang akan mengembalikan capaian yang diedit di RDM ke capaian otomatis.'

const KINDS: RdmTemplateKind[] = ['sumatif', 'sas']
const KIND_LABEL: Record<RdmTemplateKind, string> = {
  sumatif: 'Sumatif',
  sas: 'SAS',
}

export interface PushRdmInput {
  userId: string
  teachingAssignmentId: string
  confirmResend: boolean
  actingAs: 'teacher' | 'operator'
  batchId?: string
}

export interface RdmPushDifference {
  studentName: string
  app: number | null
  rdm: number
}

export interface RdmPushResult {
  status: RdmPushStatus
  step: RdmPushStep | null
  message: string
  written: number
  unsentChanges: boolean
  differences: RdmPushDifference[]
}

class PushStop extends Error {
  constructor(
    readonly status: Exclude<RdmPushStatus, 'SUCCESS'>,
    readonly step: RdmPushStep,
    message: string,
    readonly differences: RdmPushDifference[] = [],
  ) {
    super(message)
  }
}

@Injectable()
export class PushRdmUseCase {
  constructor(
    private readonly config: RdmConfig,
    private readonly lock: IRdmPushLock,
    private readonly pushes: IRdmPushRepository,
    private readonly accounts: IRdmAccountRepository,
    private readonly gateway: RdmGateway,
    private readonly submissions: IScoreSubmissionRepository,
    private readonly academic: IAcademicLookupPort,
    private readonly enrollments: IEnrollmentLookupPort,
    private readonly items: IAssessmentItemRepository,
    private readonly settings: IRdmSettingRepository,
    private readonly studentScores: IStudentScoreRepository,
    private readonly employeeIdentity: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
  ) {}

  async execute(input: PushRdmInput): Promise<RdmPushResult> {
    const cipher = this.config.requireCipher()
    if (input.actingAs === 'teacher') {
      await assertTeaches(input.userId, input.teachingAssignmentId, {
        employeeIdentity: this.employeeIdentity,
        gradingScope: this.gradingScope,
      })
    }
    return this.lock.run(() => this.push(input, cipher))
  }

  private async push(
    input: PushRdmInput,
    cipher: RdmCredentialCipher,
  ): Promise<RdmPushResult> {
    const [detail] = await this.academic.listTeachingAssignments([
      input.teachingAssignmentId,
    ])
    if (!detail) {
      throw new NotFoundException('Penugasan mengajar tidak ditemukan')
    }
    try {
      const snapshot = (await this.submissions.latestFor([detail.id])).get(
        detail.id,
      )
      if (!snapshot) {
        throw new PushStop(
          'SKIPPED',
          'snapshot',
          'Belum ada nilai yang dikirim ke wali kelas',
        )
      }
      const session = await this.login(detail, cipher)
      const rdmClassId = await this.findClass(session, detail)
      const before = await session.rows(rdmClassId)
      if (before.sent && !input.confirmResend) {
        throw new ConflictException(RDM_RESEND_MESSAGE)
      }
      const appWeights = finalWeightsOf(
        snapshotToRdmInput(snapshot, []).typeWeights,
      )
      if (
        before.weights.summative * appWeights.sas !==
        before.weights.final * appWeights.sumatif
      ) {
        const summative = Math.round(
          (100 * appWeights.sumatif) / (appWeights.sumatif + appWeights.sas),
        )
        await session.saveWeights(rdmClassId, {
          summative,
          final: 100 - summative,
        })
      }
      if (before.sent) await session.cancelSend(rdmClassId)
      const roster = await loadRoster(
        this.enrollments,
        detail.classroomId,
        detail.semesterId,
      )
      const templates = new Map<RdmTemplateKind, Buffer>()
      for (const kind of KINDS) {
        templates.set(kind, await session.template(kind, rdmClassId))
      }
      const read = new Map<RdmTemplateKind, RdmTemplateReadResult>()
      for (const kind of KINDS) {
        const template = await readRdmTemplateRows(templates.get(kind)!)
        assertAllMatched(kind, template, roster)
        read.set(kind, template)
      }
      await this.upload(
        session,
        rdmClassId,
        snapshot,
        detail,
        roster,
        templates,
        read,
      )
      const after = await session.rows(rdmClassId)
      const { differences, manual } = compareReportScores(
        after.rows,
        snapshot,
        detail,
        roster,
      )
      if (differences.length > 0) {
        throw new PushStop(
          'FAILED',
          'compare',
          `Nilai rapor di RDM berbeda dengan aplikasi untuk ${differences.length} siswa`,
          differences,
        )
      }
      await session.send(
        rdmClassId,
        after.rows.map((row) => {
          const score = manual.get(row.studentId)?.score
          return score === undefined ? row : { ...row, score: String(score) }
        }),
      )
      if (manual.size > 0) {
        const kept = new Map(
          (await session.rows(rdmClassId)).rows.map((row) => [
            row.studentId,
            row.score,
          ]),
        )
        const lost = [...manual]
          .filter(([id, { score }]) => kept.get(id) !== String(score))
          .map(([, { name }]) => name)
        if (lost.length > 0) {
          throw new PushStop(
            'FAILED',
            'send',
            `RDM tidak menyimpan nilai akhir manual untuk: ${lost.join(', ')}`,
          )
        }
      }
      return this.finish(input, {
        status: 'SUCCESS',
        step: null,
        message: 'Nilai terkirim ke RDM',
        written: after.rows.length,
        unsentChanges: await this.hasUnsent(snapshot, roster, detail.id),
        differences: [],
      })
    } catch (error) {
      if (error instanceof PushStop) {
        return this.finish(
          input,
          failure(error.status, error.step, error.message, error.differences),
        )
      }
      if (error instanceof RdmGatewayError) {
        return this.finish(input, failure('FAILED', error.step, error.message))
      }
      if (error instanceof BadRequestException) {
        return this.finish(input, failure('FAILED', 'template', error.message))
      }
      throw error
    }
  }

  private async login(
    detail: TeachingAssignmentDetail,
    cipher: RdmCredentialCipher,
  ): Promise<RdmSession> {
    const userId = detail.employeeUserId
    const account = userId ? await this.accounts.findByUser(userId) : null
    if (!userId || !account) {
      throw new PushStop(
        'SKIPPED',
        'login',
        'Guru pengampu belum menyimpan akun RDM',
      )
    }
    if (!account.verifiedAt) {
      throw new PushStop(
        'SKIPPED',
        'login',
        'Akun RDM guru pengampu perlu disimpan ulang',
      )
    }
    try {
      return await this.gateway.openSession(
        account.username,
        cipher.decrypt(account.passwordCiphertext),
      )
    } catch (error) {
      if (error instanceof RdmGatewayError && error.auth) {
        await this.accounts.markUnverified(userId)
      }
      throw error
    }
  }

  private async findClass(
    session: RdmSession,
    detail: TeachingAssignmentDetail,
  ): Promise<string> {
    const entries = await session.classes()
    const names = [detail.classroomName, detail.classroomCode].filter(
      (name): name is string => Boolean(name),
    )
    let ambiguous = false
    for (const name of names) {
      const result = matchRdmClass(entries, name, detail.subjectName)
      if ('match' in result) return result.match.rdmClassId
      ambiguous ||= result.error === 'ambiguous'
    }
    const offered = entries
      .map((entry) => `${entry.className} ${entry.subjectName}`)
      .join(', ')
    throw new PushStop(
      'FAILED',
      'classes',
      `${ambiguous ? 'Kelas lebih dari satu' : 'Kelas tidak ditemukan'} di akun RDM untuk ${names[0] ?? ''} ${detail.subjectName}. RDM menampilkan: ${offered || '-'}`,
    )
  }

  private async upload(
    session: RdmSession,
    rdmClassId: string,
    snapshot: ScoreSubmission,
    detail: TeachingAssignmentDetail,
    roster: RosterStudent[],
    templates: Map<RdmTemplateKind, Buffer>,
    read: Map<RdmTemplateKind, RdmTemplateReadResult>,
  ): Promise<void> {
    const setting = await this.settings.get()
    const plan = snapshotToRdmInput(
      snapshot,
      await this.items.findAllByTeachingAssignment(detail.id),
    )
    const fallbackKktp =
      detail.passingScore ?? (await resolveDefaultPassingScore(this.academic))
    for (const kind of KINDS) {
      const template = read.get(kind)!
      const sheets = planRdmSheets({
        kind,
        items: plan.items,
        sumatifTypes: setting.sumatifTypes.map((type) => `${type}`),
        sasType: `${setting.sasType}`,
        scoreMap: plan.scoreMap,
        students: [...matchStudents(template.rows, roster).matched.entries()],
        typeWeights:
          kind === 'sumatif' && isTypeWeighted(plan.typeWeights)
            ? plan.typeWeights
            : null,
        templateSheetCount: template.sheetNames.length,
        fallbackKktp,
      })
      if (sheets.length === 0) continue
      const file = await patchRdmTemplate(templates.get(kind)!, sheets)
      const result = await session.importWorkbook(
        kind,
        rdmClassId,
        file,
        `RDM-${KIND_LABEL[kind]}.xlsx`,
      )
      if (result.imported + result.duplicates < sheets.length) {
        throw new PushStop(
          'FAILED',
          'import',
          `RDM hanya menyimpan ${result.imported + result.duplicates} dari ${sheets.length} sheet nilai ${KIND_LABEL[kind]}`,
        )
      }
      if (result.rejected > 0) {
        throw new PushStop(
          'FAILED',
          'import',
          `RDM menolak ${result.rejected} baris nilai ${KIND_LABEL[kind]}`,
        )
      }
    }
  }

  private async hasUnsent(
    snapshot: ScoreSubmission,
    roster: RosterStudent[],
    teachingAssignmentId: string,
  ): Promise<boolean> {
    const live = (
      await Promise.all(
        roster.map((student) =>
          this.studentScores.findLiveForReportCard(student.enrollmentId),
        ),
      )
    )
      .flat()
      .filter(
        (row) =>
          row.assessmentItem.teachingAssignment.id === teachingAssignmentId,
      )
    return hasUnsentScores(
      live,
      snapshot,
      new Set(roster.map((student) => student.enrollmentId)),
    )
  }

  private async finish(
    input: PushRdmInput,
    result: RdmPushResult,
  ): Promise<RdmPushResult> {
    await this.pushes.record({
      teachingAssignmentId: input.teachingAssignmentId,
      pushedById: input.userId,
      batchId: input.batchId ?? null,
      status: result.status,
      step: result.step,
      message: result.message,
      written: result.written,
    })
    return result
  }
}

function failure(
  status: Exclude<RdmPushStatus, 'SUCCESS'>,
  step: RdmPushStep,
  message: string,
  differences: RdmPushDifference[] = [],
): RdmPushResult {
  return {
    status,
    step,
    message,
    written: 0,
    unsentChanges: false,
    differences,
  }
}

function assertAllMatched(
  kind: RdmTemplateKind,
  template: RdmTemplateReadResult,
  roster: RosterStudent[],
): void {
  const result = matchStudents(template.rows, roster)
  const problems = [
    ...result.missing.map((student) => student.name),
    ...[...result.unmatchedRows, ...result.ambiguousRows].map((row) => {
      const nis = template.rows.find((entry) => entry.row === row)?.nis
      return `baris ${row} template RDM${nis ? ` (NIS ${nis})` : ''}`
    }),
  ]
  if (problems.length > 0) {
    throw new PushStop(
      'FAILED',
      'match',
      `Siswa tidak cocok antara aplikasi dan template ${KIND_LABEL[kind]} RDM: ${problems.join(', ')}`,
    )
  }
}

function compareReportScores(
  rows: RdmReportRow[],
  snapshot: ScoreSubmission,
  detail: TeachingAssignmentDetail,
  roster: RosterStudent[],
): {
  differences: RdmPushDifference[]
  manual: Map<string, { score: number; name: string }>
} {
  const sentIds = new Set(snapshot.rows.map((row) => row.enrollmentId))
  const students = roster.filter((student) => sentIds.has(student.enrollmentId))
  const matched = matchStudents(
    rows.map((row, index) => ({ row: index, nis: row.nis, nisn: row.nisn })),
    students,
  )
  if (matched.missing.length > 0) {
    throw new PushStop(
      'FAILED',
      'compare',
      `Siswa tidak ada di rapor RDM: ${matched.missing.map((student) => student.name).join(', ')}`,
    )
  }
  const nameOf = new Map(
    students.map((student) => [student.enrollmentId, student.name]),
  )
  const differences: RdmPushDifference[] = []
  const manual = new Map<string, { score: number; name: string }>()
  for (const [index, enrollmentId] of matched.matched) {
    const [subject] = groupScoresBySubject(
      toReportCardRows(snapshot, enrollmentId, detail),
      () => detail.passingScore ?? 0,
    )
    const name = nameOf.get(enrollmentId) ?? ''
    const app = subject
      ? calculateSubjectScore({ ...subject, manualScore: undefined })
      : null
    const rdm = Number(rows[index].score)
    if ((app ?? 0) !== rdm) differences.push({ studentName: name, app, rdm })
    const final = subject ? calculateSubjectScore(subject) : null
    if (subject?.manualScore !== undefined && final !== null) {
      manual.set(rows[index].studentId, { score: final, name })
    }
  }
  return { differences, manual }
}
