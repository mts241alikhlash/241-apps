import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import type { PrismaService } from '../../core/database/prisma.service.js'
import type { IEmployeeIdentityReadPort } from '../../platform/employee-identity/employee-identity.port.js'
import { ExtracurricularUseCases } from './extracurricular.use-cases.js'

function build(
  options: {
    existing?: { id: string; supervisorEmployeeId?: string | null } | null
    clash?: boolean
    employeeId?: string | null
  } = {},
) {
  const prisma = {
    extracurricular: {
      findFirst: vi.fn(({ where }: { where: { id?: string } }) =>
        Promise.resolve(
          where.id
            ? options.existing === undefined
              ? { id: where.id }
              : options.existing
            : options.clash
              ? { id: 'other' }
              : null,
        ),
      ),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      findMany: vi.fn().mockResolvedValue([]),
    },
    extracurricularSchedule: {
      deleteMany: vi.fn().mockReturnValue('del-sched'),
    },
    extracurricularMember: {
      deleteMany: vi.fn().mockReturnValue('del-members'),
      createMany: vi.fn().mockReturnValue('create-members'),
      findMany: vi
        .fn()
        .mockResolvedValue([{ enrollmentId: 'e1' }, { enrollmentId: 'e2' }]),
    },
    $transaction: vi.fn().mockResolvedValue([]),
  }
  return {
    prisma,
    useCases: new ExtracurricularUseCases(
      prisma as unknown as PrismaService,
      {
        findEmployeeIdByUserId: vi
          .fn()
          .mockResolvedValue(options.employeeId ?? null),
      } as unknown as IEmployeeIdentityReadPort,
    ),
  }
}

const coordinator = { id: 'u-0', permissions: ['extracurriculars.manage'] }
const coach = { id: 'u-1', permissions: ['extracurricular-members.manage'] }

const input = {
  name: ' Pramuka ',
  description: null,
  supervisorEmployeeId: 'emp-1',
  schedules: [
    { dayOfWeek: 6, startTime: '14:00', endTime: '15:30', place: null },
  ],
}

describe('ExtracurricularUseCases', () => {
  it('creates an extracurricular with a trimmed name and its schedules', async () => {
    const { useCases, prisma } = build()

    await useCases.create(input)

    expect(prisma.extracurricular.create).toHaveBeenCalledWith({
      data: {
        name: 'Pramuka',
        description: null,
        supervisorEmployeeId: 'emp-1',
        schedules: { create: input.schedules },
      },
    })
  })

  it('refuses a name already used by another extracurricular', async () => {
    const { useCases, prisma } = build({ clash: true })

    await expect(useCases.create(input)).rejects.toThrow(BadRequestException)
    expect(prisma.extracurricular.create).not.toHaveBeenCalled()
  })

  it.each([
    ['ends before it starts', { startTime: '15:00', endTime: '14:00' }],
    ['has no length', { startTime: '15:00', endTime: '15:00' }],
    ['uses a day outside Senin to Ahad', { dayOfWeek: 8 }],
    ['uses a malformed time', { startTime: '7:00' }],
  ])('refuses a schedule that %s', async (_label, patch) => {
    const { useCases } = build()

    await expect(
      useCases.create({
        ...input,
        schedules: [{ ...input.schedules[0], ...patch }],
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('replaces the members of a term, dropping duplicates', async () => {
    const { useCases, prisma } = build()

    await expect(
      useCases.saveMembers('ex-1', 'sem-1', ['e1', 'e2', 'e1'], coordinator),
    ).resolves.toEqual(['e1', 'e2'])

    expect(prisma.extracurricularMember.deleteMany).toHaveBeenCalledWith({
      where: {
        extracurricularId: 'ex-1',
        semesterId: 'sem-1',
        enrollmentId: { notIn: ['e1', 'e2'] },
      },
    })
    expect(prisma.extracurricularMember.createMany).toHaveBeenCalledWith({
      data: [
        { extracurricularId: 'ex-1', enrollmentId: 'e1', semesterId: 'sem-1' },
        { extracurricularId: 'ex-1', enrollmentId: 'e2', semesterId: 'sem-1' },
      ],
      skipDuplicates: true,
    })
  })

  it('lets a supervisor change the members of only the extracurricular they supervise', async () => {
    const own = build({
      existing: { id: 'ex-1', supervisorEmployeeId: 'emp-1' },
      employeeId: 'emp-1',
    })
    await expect(
      own.useCases.saveMembers('ex-1', 'sem-1', ['e1'], coach),
    ).resolves.toEqual(['e1', 'e2'])

    const other = build({
      existing: { id: 'ex-1', supervisorEmployeeId: 'emp-2' },
      employeeId: 'emp-1',
    })
    await expect(
      other.useCases.saveMembers('ex-1', 'sem-1', ['e1'], coach),
    ).rejects.toThrow(ForbiddenException)
    expect(other.prisma.$transaction).not.toHaveBeenCalled()
  })

  it('reports a deleted or unknown extracurricular as not found', async () => {
    const { useCases } = build({ existing: null })

    await expect(useCases.members('ex-x', 'sem-1')).rejects.toThrow(
      NotFoundException,
    )
  })

  it('soft-deletes instead of removing the row', async () => {
    const { useCases, prisma } = build()

    await useCases.remove('ex-1')

    expect(prisma.extracurricular.update).toHaveBeenCalledWith({
      where: { id: 'ex-1' },
      data: { deletedAt: expect.any(Date) as unknown },
    })
  })
})
