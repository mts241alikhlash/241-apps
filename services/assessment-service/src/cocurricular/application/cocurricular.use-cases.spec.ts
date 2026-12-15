import { BadRequestException } from '@nestjs/common'
import type { PrismaService } from '../../core/database/prisma.service.js'
import type { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { ClassroomLockService } from '../../shared/classroom-lock/classroom-lock.service.js'
import { CocurricularUseCases } from './cocurricular.use-cases.js'
import { cocurricularsByEnrollment } from './cocurriculars-by-enrollment.js'

describe('CocurricularUseCases submissions & mineOnly', () => {
  const admin = {
    id: 'u-admin',
    permissions: [
      'cocurricular-scores.read',
      'cocurricular-scores.manage',
      'cocurricular-scores.manage-all',
    ],
  }

  it('returns only directly assigned classrooms when mineOnly=true', async () => {
    const prisma = {
      cocurricularTeacher: {
        findMany: vi.fn().mockResolvedValue([{ classroomId: 'cls-mine' }]),
      },
      cocurricularActivity: {
        groupBy: vi.fn().mockResolvedValue([]),
      },
    } as unknown as PrismaService
    const academic = {
      listSupervisedClassrooms: vi.fn().mockResolvedValue([
        {
          id: 'cls-sup',
          code: '7B',
          name: '7B',
          gradeId: null,
          gradeName: null,
          gradeLevel: 7,
        },
      ]),
      listSemesterClassrooms: vi.fn().mockResolvedValue([
        {
          id: 'cls-all',
          code: '9A',
          name: '9A',
          gradeId: null,
          gradeName: null,
          gradeLevel: 9,
        },
      ]),
      listClassrooms: vi.fn().mockResolvedValue([
        {
          id: 'cls-mine',
          code: '8A',
          name: '8A',
          gradeId: null,
          gradeName: null,
          gradeLevel: 8,
        },
      ]),
    } as unknown as IAcademicLookupPort
    const employees = {
      findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
    } as unknown as IEmployeeIdentityReadPort
    const enrollments = {} as unknown as IEnrollmentLookupPort
    const lock = {} as unknown as ClassroomLockService

    const useCases = new CocurricularUseCases(
      prisma,
      academic,
      employees,
      enrollments,
      lock,
    )
    const rows = await useCases.classrooms(admin, 'sem-1', true)

    expect(rows.map((r) => r.id)).toEqual(['cls-mine'])
    expect(academic.listSemesterClassrooms).not.toHaveBeenCalled()
    expect(academic.listSupervisedClassrooms).not.toHaveBeenCalled()
  })

  it('rejects submitActivity when no scores exist and snapshots when present', async () => {
    const update = vi.fn().mockResolvedValue({})
    const findScores = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { activityId: 'act-1', enrollmentId: 'enr-1', level: 'SB' },
      ])
      .mockResolvedValueOnce([
        { activityId: 'act-1', enrollmentId: 'enr-1', level: 'SB' },
      ])
    const prisma = {
      cocurricularActivity: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'act-1',
          classroomId: 'cls-1',
          semesterId: 'sem-1',
          dimension: 'Keimanan',
          description: 'Tahfidz',
          createdByUserId: 'u-admin',
          submittedAt: null,
          scoresUpdatedAt: null,
        }),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'act-1',
            classroomId: 'cls-1',
            semesterId: 'sem-1',
            dimension: 'Keimanan',
            description: 'Tahfidz',
            createdByUserId: 'u-admin',
            submittedAt: new Date('2026-12-15T10:00:00.000Z'),
            scoresUpdatedAt: new Date('2026-12-15T10:00:00.000Z'),
          },
        ]),
        update,
      },
      cocurricularScore: {
        findMany: findScores,
      },
    } as unknown as PrismaService
    const useCases = new CocurricularUseCases(
      prisma,
      {} as unknown as IAcademicLookupPort,
      {} as unknown as IEmployeeIdentityReadPort,
      {
        listByClassroom: vi.fn().mockResolvedValue([
          {
            id: 'enr-1',
            studentName: 'Ali',
            studentNis: '1',
            studentNisn: null,
            studentGender: 'MALE',
          },
        ]),
      } as unknown as IEnrollmentLookupPort,
      {
        ensureClassroomUnlocked: vi.fn().mockResolvedValue(undefined),
        areEnrollmentsLocked: vi.fn().mockResolvedValue(false),
      } as unknown as ClassroomLockService,
    )

    await expect(useCases.submitActivity(admin, 'act-1')).rejects.toThrow(
      BadRequestException,
    )

    const detail = await useCases.submitActivity(admin, 'act-1')
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'act-1' },
        data: expect.objectContaining({
          submittedById: 'u-admin',
          submittedScores: { 'enr-1': 'SB' },
        }),
      }),
    )
    expect(detail.activities[0]?.submittedAt).toBe('2026-12-15T10:00:00.000Z')
    expect(detail.activities[0]?.hasUnsentChanges).toBe(false)
  })

  it('cocurricularsByEnrollment reads only submitted snapshot scores', async () => {
    const prisma = {
      cocurricularActivity: {
        findMany: vi.fn().mockResolvedValue([
          {
            dimension: 'Keimanan',
            description: 'Tahfidz',
            submittedScores: { 'enr-1': 'SB' },
          },
        ]),
      },
    } as unknown as PrismaService

    const map = await cocurricularsByEnrollment(prisma, 'cls-1', 'sem-1', [
      'enr-1',
      'enr-2',
    ])

    expect(map.get('enr-1')).toEqual([
      {
        dimension: 'Keimanan',
        level: 'SB',
        predicate: 'sangat baik',
        description: 'Tahfidz',
      },
    ])
    expect(map.get('enr-2')).toEqual([])
  })
})
