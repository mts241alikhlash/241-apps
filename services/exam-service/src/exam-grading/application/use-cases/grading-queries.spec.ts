import { ConflictException, NotFoundException } from '@nestjs/common'
import type { ActiveEnrollment } from '../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import {
  choiceSpec,
  FakeEnrollment,
  FakeParticipantNumber,
  STUDENT_ID,
} from '../../../exam-session/application/exam-session.test-support.js'
import {
  STAFF,
  SEMESTER_ID,
  SUBJECT_ID,
  CLASSROOM_7A,
  TEACHER,
  build,
  essaySpec,
  paperWithManual,
  shortSpec,
  submitted,
} from '../exam-grading.test-support.js'
import { GetGradingSessionUseCase } from './get-grading-session/get-grading-session.use-case.js'
import { ListGradingSchedulesUseCase } from './list-grading-schedules/list-grading-schedules.use-case.js'
import { ListGradingSessionsUseCase } from './list-grading-sessions/list-grading-sessions.use-case.js'
import { ListScheduleGradingDetailsUseCase } from './list-schedule-grading-details/list-schedule-grading-details.use-case.js'

describe('grading queries', () => {
  const listSchedules = (w: ReturnType<typeof build>) =>
    new ListGradingSchedulesUseCase(
      w.scope,
      w.schedules,
      w.sessions,
      w.academic,
    )
  const listSessions = (
    w: ReturnType<typeof build>,
    numbers?: Map<string, string>,
    roster?: ActiveEnrollment[],
  ) =>
    new ListGradingSessionsUseCase(
      w.scope,
      w.schedules,
      w.sessions,
      w.students,
      new FakeParticipantNumber({ numbers: numbers ?? new Map() }),
      new FakeEnrollment({ roster: roster ?? [] }),
    )
  const getSession = (
    w: ReturnType<typeof build>,
    numbers?: Map<string, string>,
  ) =>
    new GetGradingSessionUseCase(
      w.scope,
      w.schedules,
      w.packages,
      w.questions,
      w.sessions,
      w.students,
      new FakeParticipantNumber({ numbers: numbers ?? new Map() }),
    )
  const listScheduleDetails = (
    w: ReturnType<typeof build>,
    numbers?: Map<string, string>,
  ) =>
    new ListScheduleGradingDetailsUseCase(
      w.scope,
      w.schedules,
      w.packages,
      w.questions,
      w.sessions,
      w.students,
      new FakeParticipantNumber({ numbers: numbers ?? new Map() }),
    )

  describe('schedules', () => {
    it('lists only the schedules the teacher may grade, with the counts of sessions', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })
      w.sessions.sessions.set('done', {
        ...w.sessions.sessions.get('ses-1')!,
        id: 'done',
        studentId: 'other',
        status: 'GRADED',
      })

      const page = await listSchedules(w).execute(TEACHER, {
        page: 1,
        limit: 10,
      })

      expect(page.total).toBe(1)
      expect(page.data[0]).toMatchObject({
        id: schedule.id,
        subjectId: SUBJECT_ID,
        classroomName: CLASSROOM_7A.name,
        sessions: 2,
        awaitingGrading: 1,
        graded: 1,
      })
    })

    it('hides schedules of a subject or classroom the teacher does not teach', async () => {
      const w = build({
        taught: [{ subjectId: 'other-subject', classroomId: CLASSROOM_7A.id }],
      })
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      expect(
        (await listSchedules(w).execute(TEACHER, { page: 1, limit: 10 })).total,
      ).toBe(0)
    })

    it('shows every schedule with sessions to manage-all', async () => {
      const w = build({ taught: [], employee: null })
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      expect(
        (await listSchedules(w).execute(STAFF, { page: 1, limit: 10 })).total,
      ).toBe(1)
    })

    it('shows every schedule, session list, and session detail to exam-grading.read-all', async () => {
      const w = build({ taught: [], employee: null })
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })
      const reader = {
        id: 'principal-1',
        roles: ['PRINCIPAL'],
        permissions: ['exam-grading.read', 'exam-grading.read-all'],
      }

      expect(
        (await listSchedules(w).execute(reader, { page: 1, limit: 10 })).total,
      ).toBe(1)
      expect(
        (
          await listSessions(w).execute(reader, schedule.id, {
            page: 1,
            limit: 10,
          })
        ).total,
      ).toBe(1)
      expect(
        (await getSession(w).execute(reader, 'ses-1')).session.sessionId,
      ).toBe('ses-1')
    })

    it('leaves out schedules nobody started', async () => {
      const w = build()
      await paperWithManual(w)

      expect(
        (await listSchedules(w).execute(TEACHER, { page: 1, limit: 10 })).total,
      ).toBe(0)
    })

    it('lists an ended schedule nobody started, so a makeup can be made for it', async () => {
      const w = build()
      const { schedule } = await paperWithManual(w)

      const page = await listSchedules(w).execute(
        TEACHER,
        { page: 1, limit: 10 },
        new Date(schedule.endsAt.getTime() + 60_000),
      )

      expect(page.data.map((row) => row.id)).toEqual([schedule.id])
      expect(page.data[0].sessions).toBe(0)
    })

    it('leaves out an ended schedule that has no package', async () => {
      const w = build()
      const { schedule } = await paperWithManual(w)
      w.schedules.schedules.set(schedule.id, {
        ...schedule,
        packageId: null,
        packageTitle: null,
      })

      const page = await listSchedules(w).execute(
        STAFF,
        { page: 1, limit: 10 },
        new Date(schedule.endsAt.getTime() + 60_000),
      )

      expect(page).toMatchObject({ data: [], total: 0 })
    })

    it('lists a makeup before anyone started it, only for the teacher of that class', async () => {
      const w = build()
      const { schedule } = await paperWithManual(w)
      const makeup = await w.schedules.createMakeup({
        packageId: schedule.packageId!,
        classroomId: schedule.classroomId,
        semesterId: schedule.semesterId,
        startsAt: new Date(schedule.endsAt.getTime() + 3_600_000),
        endsAt: new Date(schedule.endsAt.getTime() + 7_200_000),
        durationMinutes: 30,
        type: schedule.type,
        createdById: 'someone',
        makeupOfId: schedule.id,
        participants: [{ studentId: 'st1', reason: 'SICK', note: null }],
      })

      const mine = await listSchedules(w).execute(TEACHER, {
        page: 1,
        limit: 10,
      })
      const other = await listSchedules(build({ taught: [] })).execute(
        TEACHER,
        { page: 1, limit: 10 },
      )

      expect(mine.data.map((row) => row.id)).toEqual([makeup!.id])
      expect(other.total).toBe(0)
    })

    it('uses the semester asked for, else the active one', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      expect(
        (
          await listSchedules(w).execute(TEACHER, {
            page: 1,
            limit: 10,
            semesterId: SEMESTER_ID,
          })
        ).total,
      ).toBe(1)
      expect(
        (
          await listSchedules(w).execute(TEACHER, {
            page: 1,
            limit: 10,
            semesterId: 'sem-other',
          })
        ).total,
      ).toBe(0)
    })

    it('filters grading schedules by category when requested', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      const examPage = await listSchedules(w).execute(TEACHER, {
        page: 1,
        limit: 10,
        category: 'EXAM',
      })
      const nonExamPage = await listSchedules(w).execute(TEACHER, {
        page: 1,
        limit: 10,
        category: 'NON_EXAM',
      })

      expect(examPage.total).toBe(0)
      expect(nonExamPage.total).toBe(1)
    })
  })

  describe('sessions of a schedule', () => {
    it('lists sessions with the student name, nis and publication state', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      const page = await listSessions(w).execute(TEACHER, schedule.id, {
        page: 1,
        limit: 10,
      })

      expect(page.data[0]).toMatchObject({
        sessionId: 'ses-1',
        studentName: 'Ahmad Fauzi',
        studentNis: '2024001',
        status: 'SUBMITTED',
        awaitingGrading: true,
        publication: null,
      })
    })

    it('lists the participant number, null when none is issued', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })
      const query = { page: 1, limit: 10 }

      const issued = await listSessions(
        w,
        new Map([[STUDENT_ID, '26-0001']]),
      ).execute(TEACHER, schedule.id, query)
      const none = await listSessions(w).execute(TEACHER, schedule.id, query)

      expect(issued.data[0].participantNumber).toBe('26-0001')
      expect(none.data[0].participantNumber).toBeNull()
    })

    it('keeps the row when the student is missing from student-service', async () => {
      const w = build()
      w.students.refsByIds = () => Promise.resolve([])
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      const page = await listSessions(w).execute(TEACHER, schedule.id, {
        page: 1,
        limit: 10,
      })

      expect(page.data[0]).toMatchObject({
        studentName: null,
        studentNis: null,
      })
    })

    it('answers 404 for a schedule outside the scope and for an unknown one', async () => {
      const w = build({ taught: [] })
      const { schedule } = await paperWithManual(w)

      await expect(
        listSessions(w).execute(TEACHER, schedule.id, { page: 1, limit: 10 }),
      ).rejects.toThrow(NotFoundException)
      await expect(
        listSessions(w).execute(TEACHER, 'missing', { page: 1, limit: 10 }),
      ).rejects.toThrow(NotFoundException)
    })

    it('filters by status', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      const page = await listSessions(w).execute(TEACHER, schedule.id, {
        page: 1,
        limit: 10,
        status: 'GRADED',
      })

      expect(page.total).toBe(0)
    })

    it('lists the sessions of its makeups with the rest and marks them', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })
      const makeup = await w.schedules.createMakeup({
        packageId: schedule.packageId!,
        classroomId: schedule.classroomId,
        semesterId: schedule.semesterId,
        startsAt: new Date(schedule.endsAt.getTime() + 3_600_000),
        endsAt: new Date(schedule.endsAt.getTime() + 7_200_000),
        durationMinutes: 30,
        type: schedule.type,
        createdById: 'someone',
        makeupOfId: schedule.id,
        participants: [{ studentId: 'st1', reason: 'SICK', note: null }],
      })
      w.sessions.sessions.set('mk-1', {
        ...w.sessions.sessions.get('ses-1')!,
        id: 'mk-1',
        scheduleId: makeup!.id,
        studentId: 'st1',
        startedAt: new Date(schedule.endsAt.getTime() + 3_700_000),
      })

      const page = await listSessions(w).execute(TEACHER, schedule.id, {
        page: 1,
        limit: 10,
      })

      expect(page.total).toBe(2)
      expect(page.data.map((row) => [row.sessionId, row.makeup])).toEqual([
        ['ses-1', false],
        ['mk-1', true],
      ])
    })
  })

  describe('class roster in the session list', () => {
    const enrolled = (studentId: string): ActiveEnrollment => ({
      id: `enr-${studentId}`,
      studentId,
      classroomId: CLASSROOM_7A.id,
      semesterId: SEMESTER_ID,
    })

    it('lists enrolled students who have not sat, with no session, after those who did', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      const page = await listSessions(w, undefined, [
        enrolled(STUDENT_ID),
        enrolled('absent'),
      ]).execute(TEACHER, schedule.id, { page: 1, limit: 10 })

      expect(page.total).toBe(2)
      expect(page.data[0]).toMatchObject({ sessionId: 'ses-1' })
      expect(page.data[1]).toMatchObject({
        sessionId: null,
        studentId: 'absent',
        status: null,
        rawScore: null,
        awaitingGrading: false,
        publication: null,
        makeup: false,
      })
    })

    it('marks an absent student who is on a makeup of the exam', async () => {
      const w = build()
      const { schedule } = await paperWithManual(w)
      await w.schedules.createMakeup({
        packageId: schedule.packageId!,
        classroomId: schedule.classroomId,
        semesterId: schedule.semesterId,
        startsAt: new Date(schedule.endsAt.getTime() + 3_600_000),
        endsAt: new Date(schedule.endsAt.getTime() + 7_200_000),
        durationMinutes: 30,
        type: schedule.type,
        createdById: 'someone',
        makeupOfId: schedule.id,
        participants: [{ studentId: 'sick', reason: 'SICK', note: null }],
      })

      const page = await listSessions(w, undefined, [enrolled('sick')]).execute(
        TEACHER,
        schedule.id,
        { page: 1, limit: 10 },
      )

      expect(page.data).toMatchObject([
        { studentId: 'sick', sessionId: null, makeup: true },
      ])
    })

    it('leaves absent students out of a status filter and pages over the whole class', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })
      const roster = [enrolled(STUDENT_ID), enrolled('a'), enrolled('b')]

      const filtered = await listSessions(w, undefined, roster).execute(
        TEACHER,
        schedule.id,
        { page: 1, limit: 10, status: 'SUBMITTED' },
      )
      const second = await listSessions(w, undefined, roster).execute(
        TEACHER,
        schedule.id,
        { page: 2, limit: 2 },
      )

      expect(filtered.total).toBe(1)
      expect(second.total).toBe(3)
      expect(second.data).toHaveLength(1)
      expect(second.data[0].sessionId).toBeNull()
    })
  })

  describe('one session', () => {
    it('shows every item in paper order and marks the manual ones for the grader', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      const [choice, essay, short] = questionIds
      submitted(w, schedule, {
        [essay]: { text: 'uraian siswa' },
        [short]: { text: 'Bandung' },
      })

      const detail = await getSession(w).execute(TEACHER, 'ses-1')

      expect(detail.items.map((item) => item.questionId)).toEqual([
        choice,
        essay,
        short,
      ])
      expect(detail.items.map((item) => item.manual)).toEqual([
        false,
        true,
        true,
      ])
      expect(detail.items[0]).toMatchObject({
        number: 1,
        manual: false,
        needsGrading: false,
        score: 0,
      })
      expect(detail.items[1]).toMatchObject({
        number: 2,
        type: 'ESSAY',
        points: 10,
        guideHtml: '<p>Pedoman</p>',
        acceptedAnswers: null,
        answer: { text: 'uraian siswa' },
        score: null,
        needsGrading: true,
      })
      expect(detail.items[2]).toMatchObject({
        number: 3,
        acceptedAnswers: ['jakarta'],
        needsGrading: true,
      })
      expect(detail.session).toMatchObject({
        sessionId: 'ses-1',
        studentName: 'Ahmad Fauzi',
      })
    })

    it('does not ask for grading of a blank or missing answer', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: '  ' } })

      const detail = await getSession(w).execute(TEACHER, 'ses-1')

      expect(detail.items.map((item) => item.needsGrading)).toEqual([
        false,
        false,
        false,
      ])
    })

    it('answers 404 outside the scope and for an unknown session', async () => {
      const w = build({ taught: [] })
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })

      await expect(getSession(w).execute(TEACHER, 'ses-1')).rejects.toThrow(
        NotFoundException,
      )
      await expect(getSession(w).execute(TEACHER, 'missing')).rejects.toThrow(
        NotFoundException,
      )
    })

    it('refuses a session still in progress', async () => {
      const w = build()
      const { schedule } = await paperWithManual(w)
      submitted(w, schedule, {}, { status: 'IN_PROGRESS' })

      await expect(getSession(w).execute(TEACHER, 'ses-1')).rejects.toThrow(
        ConflictException,
      )
    })
  })

  describe('schedule details batch', () => {
    it('loads finished sessions with answers and resolves students in one call', async () => {
      const w = build()
      const refsSpy = vi.spyOn(w.students, 'refsByIds')
      const { schedule, questionIds } = await paperWithManual(w)
      const [, essay] = questionIds
      submitted(w, schedule, { [essay]: { text: 'uraian 1' } })
      submitted(
        w,
        schedule,
        {},
        { id: 'ses-prog', studentId: 'st-prog', status: 'IN_PROGRESS' },
      )

      const details = await listScheduleDetails(w).execute(TEACHER, schedule.id)

      expect(details).toHaveLength(1)
      expect(details[0].session.sessionId).toBe('ses-1')
      expect(details[0].items[1].answer).toEqual({ text: 'uraian 1' })
      expect(refsSpy).toHaveBeenCalledTimes(1)
    })

    it('carries the participant number of each student', async () => {
      const w = build()
      const { schedule, questionIds } = await paperWithManual(w)
      submitted(w, schedule, { [questionIds[1]]: { text: 'jawab' } })
      const numbers = new Map([[STUDENT_ID, '26-0001']])

      const one = await getSession(w, numbers).execute(TEACHER, 'ses-1')
      const all = await listScheduleDetails(w, numbers).execute(
        TEACHER,
        schedule.id,
      )

      expect(one.session.participantNumber).toBe('26-0001')
      expect(all[0].session.participantNumber).toBe('26-0001')
    })

    it('returns an empty list without student lookup when no finished sessions exist', async () => {
      const w = build()
      const refsSpy = vi.spyOn(w.students, 'refsByIds')
      const { schedule } = await paperWithManual(w)

      const details = await listScheduleDetails(w).execute(TEACHER, schedule.id)

      expect(details).toEqual([])
      expect(refsSpy).not.toHaveBeenCalled()
    })

    it('answers 404 when schedule is outside scope or missing', async () => {
      const w = build({ taught: [] })
      const { schedule } = await paperWithManual(w)

      await expect(
        listScheduleDetails(w).execute(TEACHER, schedule.id),
      ).rejects.toThrow(NotFoundException)
      await expect(
        listScheduleDetails(w).execute(TEACHER, 'missing'),
      ).rejects.toThrow(NotFoundException)
    })
  })

  describe('package order', () => {
    const scrambled = async () => {
      const w = build()
      const { schedule } = await paperWithManual(w, [
        choiceSpec('A'),
        choiceSpec('B'),
        shortSpec,
        essaySpec,
      ])
      const original = w.questions.findPinned.bind(w.questions)
      w.questions.findPinned = async (pins) => (await original(pins)).reverse()
      submitted(w, schedule, {})
      return { w, schedule }
    }
    const expected = [
      '<p>Soal 1</p>',
      '<p>Soal 2</p>',
      '<p>Soal 3</p>',
      '<p>Soal 4</p>',
    ]

    it('lists one session by package position numbered from one', async () => {
      const { w } = await scrambled()

      const detail = await getSession(w).execute(TEACHER, 'ses-1')

      expect(detail.items.map((item) => item.bodyHtml)).toEqual(expected)
      expect(detail.items.map((item) => item.number)).toEqual([1, 2, 3, 4])
    })

    it('lists the batch by package position numbered from one', async () => {
      const { w, schedule } = await scrambled()

      const [detail] = await listScheduleDetails(w).execute(
        TEACHER,
        schedule.id,
      )

      expect(detail.items.map((item) => item.bodyHtml)).toEqual(expected)
      expect(detail.items.map((item) => item.number)).toEqual([1, 2, 3, 4])
    })
  })
})
