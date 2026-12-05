import { PrismaStudentScoreRepository } from './prisma-student-score.repository.js'

describe('PrismaStudentScoreRepository.findAllForReportCard', () => {
  it('leaves out scores whose assessment item was deleted', async () => {
    const findMany = vi.fn().mockResolvedValue([])
    const repository = new PrismaStudentScoreRepository(
      { studentScore: { findMany } } as never,
      {} as never,
      {} as never,
      {} as never,
    )

    await repository.findAllForReportCard('enr-1')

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
          findMany: vi
            .fn()
            .mockResolvedValue([
              { teachingAssignmentId: 'ta-1', type: 'FINAL' },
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
    )

    const rows = await repository.findAllForReportCard('enr-1')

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
    expect(rows[0].assessmentItem.teachingAssignment.assessedTypes).toEqual([
      'FINAL',
    ])
  })
})
