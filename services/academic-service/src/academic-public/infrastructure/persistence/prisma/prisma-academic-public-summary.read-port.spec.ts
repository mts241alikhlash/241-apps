import { PrismaAcademicPublicSummaryReadPort } from './prisma-academic-public-summary.read-port.js'

function makePrisma() {
  return {
    academicYear: {
      findFirst: vi.fn().mockResolvedValue(null),
    },
    extracurricular: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    curricula: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    gradeAcademicYear: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    subject: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    classroom: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    gradeSubjectLayout: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  }
}

describe('PrismaAcademicPublicSummaryReadPort', () => {
  it('filters classrooms by active grade (isActive: true, deletedAt: null)', async () => {
    const prisma = makePrisma()
    prisma.academicYear.findFirst.mockResolvedValue({
      id: 'ay-1',
      name: '2026/2027',
    })
    prisma.classroom.findMany.mockResolvedValue([
      {
        id: 'cls-7a',
        code: '7A',
        name: 'Kelas 7A',
        grade: { level: 7, name: 'Kelas 7' },
      },
    ])

    const port = new PrismaAcademicPublicSummaryReadPort(prisma as never)
    const summary = await port.getRawSummary()

    expect(prisma.classroom.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          academicYearId: 'ay-1',
          isActive: true,
          deletedAt: null,
          grade: { isActive: true, deletedAt: null },
        },
      }),
    )
    expect(summary.classrooms).toEqual([
      {
        id: 'cls-7a',
        code: '7A',
        name: 'Kelas 7A',
        gradeLevel: 7,
        gradeName: 'Kelas 7',
      },
    ])
  })
})
