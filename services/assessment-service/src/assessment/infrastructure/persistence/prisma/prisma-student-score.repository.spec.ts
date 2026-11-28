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
})
