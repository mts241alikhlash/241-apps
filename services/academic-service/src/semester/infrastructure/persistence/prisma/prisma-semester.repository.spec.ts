import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { PrismaSemesterRepository } from './prisma-semester.repository.js'

describe('PrismaSemesterRepository findAll', () => {
  const semesterFindMany = vi.fn()
  const semesterCount = vi.fn()
  const teachingAssignmentGroupBy = vi.fn()
  const countBySemesters = vi.fn()

  const prisma = {
    semester: {
      findMany: semesterFindMany,
      count: semesterCount,
    },
    teachingAssignment: {
      groupBy: teachingAssignmentGroupBy,
    },
  } as unknown as PrismaService

  const enrollmentLookup = {
    countBySemesters,
  } as unknown as IEnrollmentLookupPort

  const repository = new PrismaSemesterRepository(prisma, enrollmentLookup)

  const row = {
    id: 's-1',
    academicYearId: 'y-1',
    typeId: 't-1',
    startDate: null,
    endDate: null,
    isActive: true,
    deletedAt: null,
    academicYear: { id: 'y-1', name: '2026/2027' },
    type: { id: 't-1', name: 'Ganjil', sequence: 1 },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    semesterFindMany.mockResolvedValue([row])
    semesterCount.mockResolvedValue(1)
    teachingAssignmentGroupBy.mockResolvedValue([
      { semesterId: 's-1', _count: { _all: 2 } },
    ])
    countBySemesters.mockResolvedValue(new Map([['s-1', 3]]))
  })

  it('skips enrollmentLookup and teachingAssignment counts when includeCounts is false', async () => {
    const result = await repository.findAll({
      page: 1,
      limit: 200,
      includeCounts: false,
    })

    expect(countBySemesters).not.toHaveBeenCalled()
    expect(teachingAssignmentGroupBy).not.toHaveBeenCalled()
    expect(result).toEqual({
      data: [row],
      total: 1,
      page: 1,
      limit: 200,
    })
  })

  it('attaches enrollment and teaching assignment counts by default', async () => {
    const result = await repository.findAll({ page: 1, limit: 10 })

    expect(countBySemesters).toHaveBeenCalledWith(['s-1'])
    expect(teachingAssignmentGroupBy).toHaveBeenCalledTimes(1)
    expect(result.data[0]._count).toEqual({
      enrollments: 3,
      teachingAssignments: 2,
    })
  })
})
