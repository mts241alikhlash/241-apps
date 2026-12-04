import { ForbiddenException } from '@nestjs/common'
import type { PrismaService } from '../../core/database/prisma.service.js'
import type { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { ExtracurricularScoreUseCases } from './extracurricular.use-cases.js'

const roster = {
  id: 'ex-1',
  name: 'Pramuka',
  supervisorEmployeeId: 'emp-pembina',
  enrollmentIds: ['enr-1'],
}

function build(
  employeeId: string,
  stored: object[] = [],
  homeroom: object[] = [],
) {
  const prisma = {
    extracurricularScore: {
      groupBy: vi.fn().mockResolvedValue([]),
      findMany: vi.fn().mockResolvedValue(stored),
      upsert: vi.fn((args: unknown) => args),
    },
    homeroomRecord: {
      findMany: vi.fn().mockResolvedValue(homeroom),
      upsert: vi.fn((args: unknown) => args),
    },
    $transaction: vi.fn().mockResolvedValue([]),
  }
  const useCases = new ExtracurricularScoreUseCases(
    prisma as unknown as PrismaService,
    {
      findActiveSemester: vi.fn().mockResolvedValue({ id: 'sem-1' }),
      listExtracurricularRosters: vi.fn().mockResolvedValue([roster]),
      listClassrooms: vi
        .fn()
        .mockResolvedValue([
          { id: 'cls-7a', code: 'VII-A', gradeName: 'Kelas 7' },
        ]),
    } as unknown as IAcademicLookupPort,
    {
      findEmployeeIdByUserId: vi.fn().mockResolvedValue(employeeId),
    } as unknown as IEmployeeIdentityReadPort,
    {
      search: vi.fn().mockResolvedValue([
        {
          id: 'enr-1',
          classroomId: 'cls-7a',
          studentName: 'Ahmad',
          studentNis: '001',
          studentNisn: '0099',
          studentGender: 'MALE',
        },
      ]),
    } as unknown as IEnrollmentLookupPort,
  )
  return Object.assign(
    {
      list: useCases.list.bind(useCases),
      scores: useCases.scores.bind(useCases),
      save: useCases.save.bind(useCases),
    },
    { db: prisma },
  )
}

const teacher = {
  id: 'user-1',
  permissions: ['extracurricular-scores.read', 'extracurricular-scores.manage'],
}

describe('ExtracurricularScoreUseCases', () => {
  it('lists a supervisor only the extracurriculars they supervise', async () => {
    await expect(build('emp-pembina').list(teacher)).resolves.toEqual([
      expect.objectContaining({ id: 'ex-1', canManage: true }),
    ])
    await expect(build('emp-other').list(teacher)).resolves.toEqual([])
  })

  it('lists every extracurricular, read-only, to a reader who supervises none', async () => {
    const reader = {
      id: 'user-2',
      permissions: ['extracurricular-scores.read'],
    }
    await expect(build('emp-other').list(reader)).resolves.toEqual([
      expect.objectContaining({ id: 'ex-1', canManage: false }),
    ])
  })

  it('refuses a score from a teacher who does not supervise it', async () => {
    await expect(
      build('emp-other').save(teacher, 'ex-1', [
        { enrollmentId: 'enr-1', grade: 'A', description: null },
      ]),
    ).rejects.toThrow(ForbiddenException)
  })

  it('lets manage-all fill every extracurricular', async () => {
    const admin = {
      id: 'admin',
      permissions: ['extracurricular-scores.manage-all'],
    }
    await expect(build('none').list(admin)).resolves.toEqual([
      expect.objectContaining({ canManage: true }),
    ])
  })

  it('grades members by predicate and description only, without a number', async () => {
    const useCases = build('emp-pembina', [
      { enrollmentId: 'enr-1', grade: 'B', description: 'Aktif berlatih' },
    ])

    await expect(useCases.scores('ex-1')).resolves.toEqual([
      {
        enrollmentId: 'enr-1',
        studentName: 'Ahmad',
        studentNis: '001',
        studentNisn: '0099',
        studentGender: 'MALE',
        classroomCode: 'VII-A',
        gradeName: 'Kelas 7',
        grade: 'B',
        description: 'Aktif berlatih',
      },
    ])
  })

  it('stores the predicate and description and files them into the rapor', async () => {
    const useCases = build(
      'emp-pembina',
      [],
      [
        {
          enrollmentId: 'enr-1',
          extracurriculars: [
            { name: 'Pramuka', score: 80, grade: 'B' },
            { name: 'Silat', score: null, grade: 'A' },
          ],
        },
      ],
    )

    await useCases.save(teacher, 'ex-1', [
      { enrollmentId: 'enr-1', grade: 'A', description: '  Juara latihan  ' },
    ])

    expect(useCases.db.extracurricularScore.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          grade: 'A',
          description: 'Juara latihan',
        }) as unknown,
        update: { grade: 'A', description: 'Juara latihan' },
      }),
    )
    expect(useCases.db.homeroomRecord.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: {
          extracurriculars: [
            { name: 'Silat', score: null, grade: 'A' },
            {
              name: 'Pramuka',
              score: null,
              grade: 'A',
              description: 'Juara latihan',
            },
          ],
        },
      }),
    )
  })
})
