import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../core/database/prisma.service.js'
import { AchievementUseCases } from './achievement.use-cases.js'

const input = {
  enrollmentId: 'e1',
  semesterId: 'sem-1',
  name: '  Juara MTQ  ',
  fieldId: 'f1',
  levelId: 'l1',
  rank: ' Juara 1 ',
  achievedOn: '2026-11-20',
}

function build(
  options: { existing?: object | null; field?: object | null } = {},
) {
  const prisma = {
    studentAchievement: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi
        .fn()
        .mockResolvedValue(
          options.existing === undefined ? { id: 'a1' } : options.existing,
        ),
      create: vi.fn().mockResolvedValue({ id: 'a1' }),
      update: vi.fn().mockResolvedValue({ id: 'a1' }),
    },
    competitionField: {
      findFirst: vi
        .fn()
        .mockResolvedValue(
          options.field === undefined ? { id: 'f1' } : options.field,
        ),
    },
    competitionLevel: { findFirst: vi.fn().mockResolvedValue({ id: 'l1' }) },
  }
  return {
    prisma,
    useCases: new AchievementUseCases(prisma as unknown as PrismaService),
  }
}

describe('AchievementUseCases', () => {
  it('stores a trimmed achievement with its date', async () => {
    const { useCases, prisma } = build()

    await useCases.create(input)

    expect(prisma.studentAchievement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          enrollmentId: 'e1',
          semesterId: 'sem-1',
          name: 'Juara MTQ',
          fieldId: 'f1',
          levelId: 'l1',
          rank: 'Juara 1',
          achievedOn: new Date('2026-11-20'),
        },
      }),
    )
  })

  it('refuses a blank name', async () => {
    const { useCases } = build()

    await expect(useCases.create({ ...input, name: '  ' })).rejects.toThrow(
      BadRequestException,
    )
  })

  it('refuses a competition field that no longer exists', async () => {
    const { useCases, prisma } = build({ field: null })

    await expect(useCases.create(input)).rejects.toThrow(BadRequestException)
    expect(prisma.studentAchievement.create).not.toHaveBeenCalled()
  })

  it('lists only the live achievements of the asked students in a term', async () => {
    const { useCases, prisma } = build()

    await useCases.list('sem-1', ['e1', 'e2'])

    expect(prisma.studentAchievement.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          semesterId: 'sem-1',
          deletedAt: null,
          enrollmentId: { in: ['e1', 'e2'] },
        },
      }),
    )
  })

  it('soft-deletes, and reports an unknown record as not found', async () => {
    const { useCases, prisma } = build()
    await useCases.remove('a1')
    expect(prisma.studentAchievement.update).toHaveBeenCalledWith({
      where: { id: 'a1' },
      data: { deletedAt: expect.any(Date) as unknown },
    })

    await expect(
      build({ existing: null }).useCases.remove('x'),
    ).rejects.toThrow(NotFoundException)
  })
})
