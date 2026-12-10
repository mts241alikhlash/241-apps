import { PrismaStudentScoreRepository } from './prisma-student-score.repository.js'

describe('PrismaStudentScoreRepository.findLiveForReportCard', () => {
  it('leaves out scores whose assessment item was deleted', async () => {
    const findMany = vi.fn().mockResolvedValue([])
    const repository = new PrismaStudentScoreRepository(
      { studentScore: { findMany } } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    )

    await repository.findLiveForReportCard('enr-1')

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          enrollmentId: 'enr-1',
          deletedAt: null,
          assessmentItem: { deletedAt: null },
        },
      }),
    )
  })

  it('uses the adjusted score and keeps the original beside it', async () => {
    const row = (
      id: string,
      score: number | null,
      adjustedScore: number | null,
    ) => ({
      id,
      enrollmentId: 'enr-1',
      assessmentItemId: `item-${id}`,
      score,
      adjustedScore,
      note: null,
      assessmentItem: {
        id: `item-${id}`,
        name: 'ASAS',
        type: 'FINAL',
        weight: 1,
        maxScore: 100,
        isFinalOverride: false,
        material: null,
        teachingAssignmentId: 'ta-1',
      },
    })
    const repository = new PrismaStudentScoreRepository(
      {
        studentScore: {
          findMany: vi
            .fn()
            .mockResolvedValue([
              row('a', 60, 80),
              row('b', 70, null),
              row('c', null, 75),
            ]),
        },
        assessmentWeight: { findMany: vi.fn().mockResolvedValue([]) },
        assessmentItem: {
          findMany: vi.fn().mockResolvedValue([
            {
              id: 'asas',
              name: 'ASAS',
              teachingAssignmentId: 'ta-1',
              type: 'FINAL',
              maxScore: 100,
            },
          ]),
        },
      } as never,
      {} as never,
      {
        listTeachingAssignments: vi.fn().mockResolvedValue([
          {
            id: 'ta-1',
            subjectId: 's',
            subjectName: 'Fiqih',
            subjectCode: null,
            passingScore: 75,
            classroomGradeId: 'g',
            classroomAcademicYearId: 'y',
          },
        ]),
      } as never,
      {} as never,
      {} as never,
    )

    const rows = await repository.findLiveForReportCard('enr-1')

    expect(
      rows.map(({ score, originalScore, adjusted }) => ({
        score,
        originalScore,
        adjusted,
      })),
    ).toEqual([
      { score: 80, originalScore: 60, adjusted: true },
      { score: 70, originalScore: 70, adjusted: false },
      { score: 75, originalScore: null, adjusted: true },
    ])
    expect(rows[0].assessmentItem.teachingAssignment.assessedItems).toEqual([
      { id: 'asas', name: 'ASAS', type: 'FINAL', maxScore: 100 },
    ])
  })
})

describe('PrismaStudentScoreRepository.findAllForReportCard', () => {
  const assignment = {
    id: 'ta-1',
    subjectId: 'ski',
    subjectName: 'SKI',
    subjectCode: null,
    passingScore: 75,
    classroomGradeId: 'g7',
    classroomAcademicYearId: 'ay',
  }
  const submittedRow = (enrollmentId: string, score: number) => ({
    enrollmentId,
    assessmentItemId: 'item-1',
    score,
    originalScore: score,
    adjusted: false,
    note: null,
    item: {
      name: 'ASAS',
      type: 'FINAL',
      weight: 1,
      maxScore: 100,
      isFinalOverride: false,
      material: null,
    },
  })
  const build = (submissions: Map<string, unknown>, ids: string[]) => {
    const studentFindMany = vi.fn()
    const repository = new PrismaStudentScoreRepository(
      { studentScore: { findMany: studentFindMany } } as never,
      {} as never,
      {
        listTeachingAssignments: vi.fn().mockResolvedValue([assignment]),
      } as never,
      {} as never,
      {
        teachingAssignmentsFor: vi.fn().mockResolvedValue(ids),
        latestFor: vi.fn().mockResolvedValue(submissions),
      } as never,
    )
    return { repository, studentFindMany }
  }

  it('reads the latest submission, not the live scores', async () => {
    const { repository, studentFindMany } = build(
      new Map([
        [
          'ta-1',
          {
            id: 'sub-1',
            teachingAssignmentId: 'ta-1',
            submittedById: 'u1',
            submittedAt: new Date(),
            weights: [{ type: 'FINAL', weight: 40 }],
            rows: [submittedRow('enr-1', 70), submittedRow('enr-2', 90)],
          },
        ],
      ]),
      ['ta-1'],
    )

    const rows = await repository.findAllForReportCard('enr-1')

    expect(studentFindMany).not.toHaveBeenCalled()
    expect(rows.map((row) => row.score)).toEqual([70])
    expect(rows[0].assessmentItem.teachingAssignment.subject.name).toBe('SKI')
  })

  it('returns nothing for a teaching assignment never submitted', async () => {
    const { repository } = build(new Map(), [])

    expect(await repository.findAllForReportCard('enr-1')).toEqual([])
  })
})
