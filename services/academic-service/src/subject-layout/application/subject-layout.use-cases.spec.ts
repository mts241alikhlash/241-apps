import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../core/database/prisma.service.js'
import { SubjectLayoutUseCases } from './subject-layout.use-cases.js'

function build(options: { grade?: object | null; subjects?: number } = {}) {
  const prisma = {
    grade: {
      findFirst: vi
        .fn()
        .mockResolvedValue(
          options.grade === undefined ? { id: 'g7' } : options.grade,
        ),
    },
    subject: { count: vi.fn().mockResolvedValue(options.subjects ?? 2) },
    gradeSubjectLayout: {
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: vi.fn().mockReturnValue('delete'),
      createMany: vi.fn().mockReturnValue('create'),
    },
    $transaction: vi.fn().mockResolvedValue([]),
  }
  return {
    prisma,
    useCases: new SubjectLayoutUseCases(prisma as unknown as PrismaService),
  }
}

const entries = [
  { subjectId: 's1', parentLabel: ' Al-Quran ', sortOrder: 1 },
  { subjectId: 's2', parentLabel: '  ', sortOrder: 2 },
]

describe('SubjectLayoutUseCases', () => {
  it('replaces the layout of a grade, trimming the sub-group', async () => {
    const { useCases, prisma } = build()

    await useCases.replace('g7', entries)

    expect(prisma.gradeSubjectLayout.deleteMany).toHaveBeenCalledWith({
      where: { gradeId: 'g7' },
    })
    expect(prisma.gradeSubjectLayout.createMany).toHaveBeenCalledWith({
      data: [
        {
          gradeId: 'g7',
          subjectId: 's1',
          parentLabel: 'Al-Quran',
          sortOrder: 1,
        },
        { gradeId: 'g7', subjectId: 's2', parentLabel: null, sortOrder: 2 },
      ],
    })
  })

  it('refuses a subject listed twice', async () => {
    const { useCases, prisma } = build()

    await expect(
      useCases.replace('g7', [entries[0], entries[0]]),
    ).rejects.toThrow(BadRequestException)
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('refuses a subject that does not exist', async () => {
    const { useCases } = build({ subjects: 1 })

    await expect(useCases.replace('g7', entries)).rejects.toThrow(
      BadRequestException,
    )
  })

  it('reports an unknown grade as not found', async () => {
    const { useCases } = build({ grade: null })

    await expect(useCases.replace('gx', entries)).rejects.toThrow(
      NotFoundException,
    )
  })

  it('reads a grade layout in its sort order', async () => {
    const { useCases, prisma } = build()

    await useCases.list('g7')

    expect(prisma.gradeSubjectLayout.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { gradeId: 'g7' },
        orderBy: { sortOrder: 'asc' },
      }),
    )
  })
})
