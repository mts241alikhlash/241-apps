import { ListGradingSessionsUseCase } from './list-grading-sessions.use-case.js'

const session = (
  id: string,
  studentId: string,
  scheduleId: string,
  status: string,
) => ({
  id,
  studentId,
  scheduleId,
  status,
  rawScore: 0,
  maxScore: 100,
  submittedAt: null,
  violationCount: 0,
})

function build(sessions: ReturnType<typeof session>[]) {
  return new ListGradingSessionsUseCase(
    {
      forRead: vi
        .fn()
        .mockResolvedValue({ allows: () => Promise.resolve(true) }),
    } as never,
    {
      findById: vi.fn().mockResolvedValue({
        id: 'reg',
        kind: 'REGULAR',
        subjectId: 's',
        classroomId: 'c',
        semesterId: 'sem',
      }),
      findMakeupsOf: vi.fn().mockResolvedValue([{ id: 'mk1' }]),
      listParticipants: vi.fn().mockResolvedValue([{ studentId: 'b' }]),
    } as never,
    {
      findPageBySchedules: vi.fn(
        (_ids: string[], page: number, limit: number) =>
          Promise.resolve({
            data: sessions,
            total: sessions.length,
            page,
            limit,
          }),
      ),
      publicationStatuses: vi.fn().mockResolvedValue(new Map()),
    } as never,
    {
      refsByIds: vi.fn((ids: string[]) =>
        Promise.resolve(
          ids.map((id) => ({ id, name: id.toUpperCase(), nis: null })),
        ),
      ),
    } as never,
    { findNumbers: vi.fn().mockResolvedValue(new Map()) } as never,
    {
      listActiveByClassroom: vi
        .fn()
        .mockResolvedValue([{ studentId: 'a' }, { studentId: 'b' }]),
    } as never,
  )
}

const user = { id: 'u', permissions: ['exam-grading.read-all'] }

describe('ListGradingSessionsUseCase', () => {
  it('lists a student who sat the makeup once, with the makeup session', async () => {
    const useCase = build([
      session('orig-a', 'a', 'reg', 'GRADED'),
      session('orig-b', 'b', 'reg', 'GRADED'),
      session('mk-b', 'b', 'mk1', 'GRADED'),
    ])

    const page = await useCase.execute(user as never, 'reg', {
      page: 1,
      limit: 50,
    })

    expect(
      page.data.map((row) => [row.studentId, row.sessionId, row.makeup]),
    ).toEqual([
      ['a', 'orig-a', false],
      ['b', 'mk-b', true],
    ])
    expect(page.total).toBe(2)
  })

  it('drops a superseded original session when filtering by status', async () => {
    const useCase = build([
      session('orig-b', 'b', 'reg', 'GRADED'),
      session('mk-b', 'b', 'mk1', 'GRADED'),
    ])

    const page = await useCase.execute(user as never, 'reg', {
      page: 1,
      limit: 50,
      status: 'GRADED',
    })

    expect(page.data.map((row) => row.sessionId)).toEqual(['mk-b'])
  })
})
