import { ListScheduleGradingDetailsUseCase } from './list-schedule-grading-details.use-case.js'

vi.mock('../../../../exam-session/application/load-paper-sources.js', () => ({
  loadPaperSources: vi.fn((_s: unknown, _p: unknown, _q: unknown, id: string) =>
    Promise.resolve([{ scheduleId: id }]),
  ),
}))
vi.mock('../../grading-item.js', () => ({
  toGradingSessionDetail: (
    session: { id: string; scheduleId: string },
    sources: { scheduleId: string }[],
  ) => ({
    session: { sessionId: session.id, scheduleId: session.scheduleId },
    sourcesOf: sources[0]?.scheduleId,
  }),
}))

const schedule = (id: string, kind: 'REGULAR' | 'MAKEUP') => ({
  id,
  kind,
  subjectId: 'sub',
  classroomId: 'cls',
  semesterId: 'sem',
})

function build(makeups: ReturnType<typeof schedule>[]) {
  const sessionsBySchedule: Record<
    string,
    { id: string; studentId: string; scheduleId: string }[]
  > = {
    reg: [
      { id: 's1', studentId: 'a', scheduleId: 'reg' },
      { id: 's0', studentId: 'b', scheduleId: 'reg' },
    ],
    mk1: [{ id: 's2', studentId: 'b', scheduleId: 'mk1' }],
  }
  const listByScheduleStatuses = vi.fn((id: string) =>
    Promise.resolve(sessionsBySchedule[id] ?? []),
  )
  const findById = vi.fn((id: string) =>
    Promise.resolve(
      id === 'reg' ? schedule('reg', 'REGULAR') : schedule(id, 'MAKEUP'),
    ),
  )
  const useCase = new ListScheduleGradingDetailsUseCase(
    {
      forRead: vi
        .fn()
        .mockResolvedValue({ allows: () => Promise.resolve(true) }),
    } as never,
    { findById, findMakeupsOf: vi.fn().mockResolvedValue(makeups) } as never,
    {} as never,
    {} as never,
    {
      listByScheduleStatuses,
      listAnswersBySessionIds: vi.fn().mockResolvedValue([]),
    } as never,
    { refsByIds: vi.fn().mockResolvedValue([]) },
    { findNumbers: vi.fn().mockResolvedValue(new Map()) } as never,
  )
  return { useCase, listByScheduleStatuses }
}

const user = { id: 'u', permissions: ['exam-grading.read-all'] }

describe('ListScheduleGradingDetailsUseCase', () => {
  it('includes the finished sessions of the makeups of a regular schedule', async () => {
    const { useCase } = build([schedule('mk1', 'MAKEUP')])

    const details = (await useCase.execute(
      user as never,
      'reg',
    )) as unknown as {
      session: { sessionId: string; scheduleId: string }
      sourcesOf: string
    }[]

    expect(details.map((d) => [d.session.sessionId, d.sourcesOf])).toEqual([
      ['s1', 'reg'],
      ['s2', 'mk1'],
    ])
  })

  it('reads only its own sessions for a makeup schedule', async () => {
    const { useCase, listByScheduleStatuses } = build([])

    await useCase.execute(user as never, 'mk1')

    expect(listByScheduleStatuses.mock.calls.map((call) => call[0])).toEqual([
      'mk1',
    ])
  })
})
