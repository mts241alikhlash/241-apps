import type { PrismaService } from '../../../../core/database/prisma.service.js'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { IProfileLookupPort } from '../../../../platform/profile-lookup/profile-lookup.port.js'
import { PrismaReportCardRepository } from './prisma-report-card.repository.js'

describe('classroom ranks of stored report cards', () => {
  const card = (
    id: string,
    totalAverage: number,
    scores: [string, number][],
  ) => ({
    id,
    enrollmentId: `enr-${id}`,
    totalAverage,
    rank: null,
    isPublished: false,
    subjects: scores.map(([subjectId, score]) => ({ subjectId, score })),
  })

  it('averages over every subject of the class, a missing subject counting as 0', async () => {
    const update = vi.fn().mockResolvedValue({})
    const prisma = {
      reportCard: {
        findMany: vi.fn().mockResolvedValue([
          card('amelia', 86.67, [
            ['mtk', 88],
            ['ipa', 88],
            ['uf', 84],
          ]),
          card('neng', 88, [
            ['mtk', 88],
            ['ipa', 88],
          ]),
        ]),
        update,
      },
    } as unknown as PrismaService
    const repository = new PrismaReportCardRepository(
      prisma,
      {} as IAcademicLookupPort,
      {
        search: vi
          .fn()
          .mockResolvedValue([{ id: 'enr-amelia' }, { id: 'enr-neng' }]),
      } as unknown as IEnrollmentLookupPort,
      {} as IProfileLookupPort,
    )

    const rank = await repository.calculateAndApplyClassroomRanks(
      'class-1',
      'sem-1',
      'enr-neng',
    )

    expect(rank).toBe(2)
    expect(update).toHaveBeenCalledWith({
      where: { id: 'amelia' },
      data: { rank: 1 },
    })
    expect(update).toHaveBeenCalledWith({
      where: { id: 'neng' },
      data: { totalAverage: 58.67, rank: 2 },
    })
  })
})
