import { PrismaClassroomRepository } from './prisma-classroom.repository.js'

describe('PrismaClassroomRepository.listDetails', () => {
  const findFirstYear = vi.fn()
  const findManyClassrooms = vi.fn()
  const employeeFindMany = vi.fn()
  const profileFindMany = vi.fn()

  const repository = new PrismaClassroomRepository(
    {
      academicYear: { findFirst: findFirstYear },
      classroom: { findMany: findManyClassrooms },
    } as never,
    {} as never,
    { findMany: employeeFindMany } as never,
    { findByUserIds: profileFindMany },
  )

  beforeEach(() => {
    vi.clearAllMocks()
    findManyClassrooms.mockResolvedValue([])
  })

  it('resolves active academic year when omitted and skips supervisor lookups', async () => {
    findFirstYear.mockResolvedValue({ id: 'year-active' })

    await repository.listDetails({ gradeId: 'grade-7' })

    expect(findFirstYear).toHaveBeenCalledWith({
      where: { isActive: true, deletedAt: null },
      select: { id: true },
    })
    expect(findManyClassrooms).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        isActive: true,
        academicYearId: 'year-active',
        gradeId: 'grade-7',
      },
      select: {
        id: true,
        code: true,
        name: true,
        gradeId: true,
        academicYearId: true,
        capacity: true,
        grade: { select: { level: true, name: true } },
      },
      orderBy: [{ grade: { level: 'asc' } }, { code: 'asc' }],
    })
    expect(employeeFindMany).not.toHaveBeenCalled()
    expect(profileFindMany).not.toHaveBeenCalled()
  })

  it('uses explicit academicYearId without querying active academic year', async () => {
    await repository.listDetails({ academicYearId: 'year-1' })

    expect(findFirstYear).not.toHaveBeenCalled()
    expect(findManyClassrooms).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          deletedAt: null,
          isActive: true,
          academicYearId: 'year-1',
        },
      }),
    )
  })
})
