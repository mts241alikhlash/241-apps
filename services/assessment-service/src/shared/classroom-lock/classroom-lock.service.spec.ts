import { ConflictException } from '@nestjs/common'
import type { PrismaService } from '../../core/database/prisma.service.js'
import type { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import type { IEnrollmentLookupPort } from '../../platform/enrollment-lookup/enrollment-lookup.port.js'
import {
  CLASSROOM_LOCKED_CODE,
  ClassroomLockService,
} from './classroom-lock.service.js'

describe('ClassroomLockService', () => {
  function build(locked: boolean) {
    const prisma = {
      reportCard: {
        findFirst: vi.fn().mockResolvedValue(locked ? { id: 'rc-1' } : null),
      },
    } as unknown as PrismaService
    const enrollments = {
      listByClassroom: vi.fn().mockResolvedValue([{ id: 'enr-1' }]),
    } as unknown as IEnrollmentLookupPort
    const academic = {
      listTeachingAssignments: vi
        .fn()
        .mockResolvedValue([{ classroomId: 'cls-1', semesterId: 'sem-1' }]),
    } as unknown as IAcademicLookupPort
    return new ClassroomLockService(prisma, enrollments, academic)
  }

  it('throws ConflictException with CLASSROOM_LOCKED when any report card is published', async () => {
    const service = build(true)

    await expect(
      service.ensureClassroomUnlocked('cls-1', 'sem-1'),
    ).rejects.toThrow(ConflictException)
    await expect(
      service.ensureAssignmentUnlocked('ta-1'),
    ).rejects.toMatchObject({
      response: expect.objectContaining({ code: CLASSROOM_LOCKED_CODE }),
    })
  })

  it('passes when no report card is published', async () => {
    const service = build(false)

    await expect(
      service.ensureClassroomUnlocked('cls-1', 'sem-1'),
    ).resolves.toBeUndefined()
    await expect(
      service.ensureEnrollmentsUnlocked(['enr-1']),
    ).resolves.toBeUndefined()
  })
})
