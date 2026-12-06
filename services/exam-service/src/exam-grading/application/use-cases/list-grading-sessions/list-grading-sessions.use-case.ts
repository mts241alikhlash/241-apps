import { withoutSupersededSessions } from '../../superseded-sessions.js'
import { Injectable, NotFoundException } from '@nestjs/common'
import { IExamScheduleRepository } from '../../../../exam-schedule/domain/repositories/exam-schedule.repository.js'
import type {
  ExamSession,
  ExamSessionStatus,
} from '../../../../exam-session/domain/entities/exam-session.entity.js'
import { IExamSessionRepository } from '../../../../exam-session/domain/repositories/exam-session.repository.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IParticipantNumberPort } from '../../../../platform/participant-number/participant-number.port.js'
import { IStudentDirectoryPort } from '../../../../platform/student-directory/student-directory.port.js'
import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import {
  GradingScopeService,
  type GradingUser,
} from '../../grading-scope.service.js'

export interface GradingSessionRow {
  sessionId: string | null
  studentId: string
  studentName: string | null
  studentNis: string | null
  participantNumber: string | null
  status: ExamSession['status'] | null
  submittedAt: Date | null
  rawScore: number | null
  maxScore: number | null
  awaitingGrading: boolean
  violationCount: number
  publication: 'PENDING' | 'SENT' | null
  makeup: boolean
}

const ROSTER_LIMIT = 1000

@Injectable()
export class ListGradingSessionsUseCase {
  constructor(
    private readonly scope: GradingScopeService,
    private readonly schedules: IExamScheduleRepository,
    private readonly sessions: IExamSessionRepository,
    private readonly students: IStudentDirectoryPort,
    private readonly participantNumbers: IParticipantNumberPort,
    private readonly enrollments: IEnrollmentLookupPort,
  ) {}

  async execute(
    user: GradingUser,
    scheduleId: string,
    query: { page: number; limit: number; status?: ExamSessionStatus },
  ): Promise<PaginatedResult<GradingSessionRow>> {
    const schedule = await this.schedules.findById(scheduleId)
    const scope = await this.scope.forRead(user)
    if (
      schedule === null ||
      !(await scope.allows(
        schedule.subjectId,
        schedule.classroomId,
        schedule.semesterId,
      ))
    ) {
      throw new NotFoundException('Jadwal tidak ditemukan')
    }

    const makeups =
      schedule.kind === 'REGULAR'
        ? await this.schedules.findMakeupsOf(scheduleId)
        : []
    const scheduleIds = [scheduleId, ...makeups.map((makeup) => makeup.id)]
    if (query.status !== undefined || schedule.kind !== 'REGULAR') {
      const page = await this.sessions.findPageBySchedules(
        scheduleIds,
        query.page,
        query.limit,
        query.status,
      )
      const kept = withoutSupersededSessions(page.data, scheduleId)
      return {
        ...page,
        total: page.total - (page.data.length - kept.length),
        data: await this.toRows(
          kept.map((session) => ({
            studentId: session.studentId,
            session,
            makeup: session.scheduleId !== scheduleId,
          })),
          schedule.semesterId,
        ),
      }
    }

    const sessions = await this.sessions.findPageBySchedules(
      scheduleIds,
      1,
      ROSTER_LIMIT,
    )
    const current = withoutSupersededSessions(sessions.data, scheduleId)
    const sat = new Set(current.map((session) => session.studentId))
    const onMakeup = new Set<string>()
    for (const makeup of makeups) {
      for (const row of await this.schedules.listParticipants(makeup.id)) {
        onMakeup.add(row.studentId)
      }
    }
    const absent = (
      await this.rosterOf(schedule.classroomId, schedule.semesterId)
    ).filter((studentId) => !sat.has(studentId))
    const rows = await this.toRows(
      [
        ...current.map((session) => ({
          studentId: session.studentId,
          session,
          makeup: session.scheduleId !== scheduleId,
        })),
        ...absent.map((studentId) => ({
          studentId,
          session: null,
          makeup: onMakeup.has(studentId),
        })),
      ],
      schedule.semesterId,
    )
    const sessionRows = rows.slice(0, current.length)
    const absentRows = rows
      .slice(current.length)
      .sort((a, b) =>
        (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id'),
      )
    const all = [...sessionRows, ...absentRows]
    const start = (query.page - 1) * query.limit
    return {
      data: all.slice(start, start + query.limit),
      total: all.length,
      page: query.page,
      limit: query.limit,
    }
  }

  private async toRows(
    entries: {
      studentId: string
      session: ExamSession | null
      makeup: boolean
    }[],
    semesterId: string,
  ): Promise<GradingSessionRow[]> {
    const studentIds = entries.map((entry) => entry.studentId)
    const sessionIds = entries.flatMap((entry) =>
      entry.session ? [entry.session.id] : [],
    )
    const [refs, publications, numbers] = await Promise.all([
      this.students.refsByIds(studentIds),
      this.sessions.publicationStatuses(sessionIds),
      this.numbersOf(studentIds, semesterId),
    ])
    const refOf = new Map(refs.map((ref) => [ref.id, ref]))
    return entries.map(({ studentId, session, makeup }) => ({
      sessionId: session?.id ?? null,
      studentId,
      studentName: refOf.get(studentId)?.name ?? null,
      studentNis: refOf.get(studentId)?.nis ?? null,
      participantNumber: numbers.get(studentId) ?? null,
      status: session?.status ?? null,
      submittedAt: session?.submittedAt ?? null,
      rawScore: session?.rawScore ?? null,
      maxScore: session?.maxScore ?? null,
      awaitingGrading:
        session?.status === 'SUBMITTED' || session?.status === 'EXPIRED',
      violationCount: session?.violationCount ?? 0,
      publication: session ? (publications.get(session.id) ?? null) : null,
      makeup,
    }))
  }

  private async rosterOf(
    classroomId: string,
    semesterId: string,
  ): Promise<string[]> {
    try {
      return (
        await this.enrollments.listActiveByClassroom(classroomId, semesterId)
      ).map((enrollment) => enrollment.studentId)
    } catch {
      return []
    }
  }

  private async numbersOf(
    studentIds: string[],
    semesterId: string,
  ): Promise<Map<string, string>> {
    if (studentIds.length === 0) return new Map()
    try {
      return await this.participantNumbers.findNumbers(studentIds, semesterId)
    } catch {
      return new Map()
    }
  }
}
