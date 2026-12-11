import { PrismaScoreSubmissionRepository } from './prisma-score-submission.repository.js'

describe('PrismaScoreSubmissionRepository', () => {
  it('latestFor asks the database for only the newest submission per teaching assignment', async () => {
    const queryRaw = vi.fn().mockResolvedValue([
      {
        id: 'new',
        teaching_assignment_id: 'ta-1',
        submitted_by_id: null,
        submitted_at: new Date('2026-12-06T03:00:00Z'),
        weights: [{ type: 'FINAL', weight: 40 }],
        rows: [],
      },
      {
        id: 'ta2',
        teaching_assignment_id: 'ta-2',
        submitted_by_id: 'u1',
        submitted_at: new Date('2026-12-05T03:00:00Z'),
        weights: [],
        rows: [],
      },
    ])
    const repository = new PrismaScoreSubmissionRepository({
      $queryRaw: queryRaw,
    } as never)

    const latest = await repository.latestFor(['ta-1', 'ta-2'])

    const sql = (queryRaw.mock.calls[0][0] as string[]).join('?')
    expect(sql).toContain('DISTINCT ON ("teaching_assignment_id")')
    expect(sql).toContain('"submitted_at" DESC')
    expect(latest.size).toBe(2)
    expect(latest.get('ta-1')).toMatchObject({
      id: 'new',
      teachingAssignmentId: 'ta-1',
      submittedById: null,
    })
    expect(latest.get('ta-2')?.submittedById).toBe('u1')
  })

  it('latestFor shows the current item name, not the one saved at sending', async () => {
    const row = (assessmentItemId: string, name: string) => ({
      enrollmentId: 'e1',
      assessmentItemId,
      score: 80,
      originalScore: 80,
      adjusted: false,
      note: null,
      item: {
        name,
        type: 'FINAL',
        weight: 1,
        maxScore: 100,
        isFinalOverride: false,
        material: null,
      },
    })
    const queryRaw = vi.fn().mockResolvedValue([
      {
        id: 's1',
        teaching_assignment_id: 'ta-1',
        submitted_by_id: null,
        submitted_at: new Date('2026-12-07T00:00:00Z'),
        weights: [],
        rows: [
          row('item-asas', 'Ujian Akhir Semester Ganjil 2026/2027'),
          row('item-gone', 'UH 1'),
        ],
      },
    ])
    const findMany = vi
      .fn()
      .mockResolvedValue([
        { id: 'item-asas', name: 'Asesmen Sumatif Akhir Semester' },
      ])
    const repository = new PrismaScoreSubmissionRepository({
      $queryRaw: queryRaw,
      assessmentItem: { findMany },
    } as never)

    const latest = await repository.latestFor(['ta-1'])

    expect(findMany).toHaveBeenCalledWith({
      where: { id: { in: ['item-asas', 'item-gone'] } },
      select: { id: true, name: true },
    })
    expect(latest.get('ta-1')?.rows.map((r) => r.item.name)).toEqual([
      'Asesmen Sumatif Akhir Semester',
      'UH 1',
    ])
  })

  it('latestFor asks nothing for an empty list', async () => {
    const queryRaw = vi.fn()
    const repository = new PrismaScoreSubmissionRepository({
      $queryRaw: queryRaw,
    } as never)

    expect((await repository.latestFor([])).size).toBe(0)
    expect(queryRaw).not.toHaveBeenCalled()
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
