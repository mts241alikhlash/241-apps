import { PrismaScoreSubmissionRepository } from './prisma-score-submission.repository.js'

const stored = (id: string, teachingAssignmentId: string, at: string) => ({
  id,
  teachingAssignmentId,
  submittedById: null,
  submittedAt: new Date(at),
  weights: [{ type: 'FINAL', weight: 40 }],
  rows: [],
})

describe('PrismaScoreSubmissionRepository', () => {
  it('latestFor returns only the newest submission per teaching assignment', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValue([
        stored('new', 'ta-1', '2026-12-06T03:00:00Z'),
        stored('ta2', 'ta-2', '2026-12-05T03:00:00Z'),
        stored('old', 'ta-1', '2026-12-04T03:00:00Z'),
      ])
    const repository = new PrismaScoreSubmissionRepository({
      scoreSubmission: { findMany },
    } as never)

    const latest = await repository.latestFor(['ta-1', 'ta-2'])

    expect(findMany).toHaveBeenCalledWith({
      where: { teachingAssignmentId: { in: ['ta-1', 'ta-2'] } },
      orderBy: { submittedAt: 'desc' },
    })
    expect(latest.size).toBe(2)
    expect(latest.get('ta-1')?.id).toBe('new')
  })

  it('latestFor asks nothing for an empty list', async () => {
    const findMany = vi.fn()
    const repository = new PrismaScoreSubmissionRepository({
      scoreSubmission: { findMany },
    } as never)

    expect((await repository.latestFor([])).size).toBe(0)
    expect(findMany).not.toHaveBeenCalled()
  })

  it('create stores rows and weights as JSON', async () => {
    const create = vi
      .fn()
      .mockImplementation(({ data }) =>
        Promise.resolve({ ...data, id: 's1', submittedAt: new Date() }),
      )
    const repository = new PrismaScoreSubmissionRepository({
      scoreSubmission: { create },
    } as never)
    const rows = [
      {
        enrollmentId: 'e1',
        assessmentItemId: 'i1',
        score: 80,
        originalScore: 80,
        adjusted: false,
        note: null,
        item: {
          name: 'UH 1',
          type: 'DAILY' as const,
          weight: 1,
          maxScore: 100,
          isFinalOverride: false,
          material: null,
        },
      },
    ]

    const saved = await repository.create({
      teachingAssignmentId: 'ta-1',
      submittedById: 'u1',
      weights: [{ type: 'DAILY' as never, weight: 60 }],
      rows: rows as never,
    })

    expect(create).toHaveBeenCalledWith({
      data: {
        teachingAssignmentId: 'ta-1',
        submittedById: 'u1',
        weights: [{ type: 'DAILY', weight: 60 }],
        rows,
      },
    })
    expect(saved.rows).toEqual(rows)
  })

  it('teachingAssignmentsFor lists the teaching assignments whose submissions hold the enrollment', async () => {
    const queryRaw = vi
      .fn()
      .mockResolvedValue([
        { teaching_assignment_id: 'ta-1' },
        { teaching_assignment_id: 'ta-2' },
      ])
    const repository = new PrismaScoreSubmissionRepository({
      $queryRaw: queryRaw,
    } as never)

    expect(await repository.teachingAssignmentsFor('enr-1')).toEqual([
      'ta-1',
      'ta-2',
    ])
    expect(JSON.stringify(queryRaw.mock.calls[0])).toContain('enr-1')
  })
})
