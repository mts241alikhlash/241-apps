import type { GradingSchedule } from '../../../application/use-cases/list-grading-schedules/list-grading-schedules.use-case.js'
import type { GradingSessionRow } from '../../../application/use-cases/list-grading-sessions/list-grading-sessions.use-case.js'
import {
  GradingScheduleDto,
  GradingSessionRowDto,
} from './grading-response.dto.js'

describe('GradingScheduleDto', () => {
  it('tells the exam type with the schedule', () => {
    const schedule = {
      id: 's1',
      packageTitle: 'Bilangan',
      subjectId: 'subject-1',
      classroomId: 'c1',
      classroomName: 'VII A',
      semesterId: 'sem',
      type: 'MIDTERM',
      startsAt: new Date('2026-11-02T01:00:00.000Z'),
      endsAt: new Date('2026-11-02T03:00:00.000Z'),
      sessions: 3,
      awaitingGrading: 1,
      graded: 2,
    } as GradingSchedule

    expect(GradingScheduleDto.fromDomain(schedule).type).toBe('MIDTERM')
    expect(GradingScheduleDto.fromDomain(schedule).category).toBe('EXAM')
  })

  it('marks the title of a makeup', () => {
    const base = {
      id: 's2',
      packageTitle: 'Bilangan',
      subjectId: 'subject-1',
      classroomId: 'c1',
      classroomName: 'VII A',
      semesterId: 'sem',
      type: 'MIDTERM',
      startsAt: new Date('2026-11-05T01:00:00.000Z'),
      endsAt: new Date('2026-11-05T03:00:00.000Z'),
      sessions: 1,
      awaitingGrading: 0,
      graded: 1,
    }

    expect(
      GradingScheduleDto.fromDomain({
        ...base,
        kind: 'MAKEUP',
      } as GradingSchedule).title,
    ).toBe('Bilangan (Susulan)')
    expect(
      GradingScheduleDto.fromDomain({
        ...base,
        kind: 'REGULAR',
      } as GradingSchedule).title,
    ).toBe('Bilangan')
  })

  it('carries what the makeup dialog needs: the package, the duration and the kind', () => {
    const dto = GradingScheduleDto.fromDomain({
      id: 's3',
      packageId: 'p1',
      packageTitle: 'Bilangan',
      durationMinutes: 60,
      kind: 'REGULAR',
      subjectId: 'subject-1',
      classroomId: 'c1',
      classroomName: 'VII A',
      semesterId: 'sem',
      type: 'MIDTERM',
      startsAt: new Date('2026-11-02T01:00:00.000Z'),
      endsAt: new Date('2026-11-02T03:00:00.000Z'),
      sessions: 0,
      awaitingGrading: 0,
      graded: 0,
    } as GradingSchedule)

    expect(dto).toMatchObject({
      packageId: 'p1',
      durationMinutes: 60,
      kind: 'REGULAR',
    })
  })

  it('keeps a missing package as null', () => {
    const dto = GradingScheduleDto.fromDomain({
      id: 's4',
      packageId: null,
      packageTitle: null,
      durationMinutes: 60,
      kind: 'REGULAR',
      type: 'MIDTERM',
      startsAt: new Date('2026-11-02T01:00:00.000Z'),
      endsAt: new Date('2026-11-02T03:00:00.000Z'),
    } as GradingSchedule)

    expect(dto.packageId).toBeNull()
    expect(dto.title).toBe('')
  })
})

describe('makeup links in the grading DTOs', () => {
  it('tells which exam a makeup schedule replaces', () => {
    const dto = GradingScheduleDto.fromDomain({
      id: 'm1',
      kind: 'MAKEUP',
      makeupOfId: 'regular-1',
      packageTitle: 'Bilangan',
      type: 'MIDTERM',
      startsAt: new Date('2026-11-05T01:00:00.000Z'),
      endsAt: new Date('2026-11-05T03:00:00.000Z'),
    } as GradingSchedule)

    expect(dto.makeupOfId).toBe('regular-1')
  })

  it('marks a session row that comes from a makeup', () => {
    const row = {
      sessionId: 'x',
      studentId: 'y',
      studentName: null,
      studentNis: null,
      participantNumber: null,
      status: 'GRADED',
      submittedAt: null,
      rawScore: null,
      maxScore: null,
      awaitingGrading: false,
      violationCount: 0,
      publication: null,
      makeup: true,
    } as GradingSessionRow

    expect(GradingSessionRowDto.fromDomain(row).makeup).toBe(true)
  })
})
