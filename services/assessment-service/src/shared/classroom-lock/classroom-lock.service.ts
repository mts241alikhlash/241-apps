import { ConflictException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import { IEnrollmentLookupPort } from '../../platform/enrollment-lookup/enrollment-lookup.port.js'

const ENROLLMENT_LIMIT = 2000

export const CLASSROOM_LOCKED_CODE = 'CLASSROOM_LOCKED'
export const CLASSROOM_LOCKED_MESSAGE =
  'Nilai kelas ini sudah dikunci. Buka kunci rapor terlebih dahulu untuk mengubah nilai.'

@Injectable()
export class ClassroomLockService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly enrollments: IEnrollmentLookupPort,
    private readonly academic: IAcademicLookupPort,
  ) {}

  async isClassroomLocked(
    classroomId: string,
    semesterId: string,
  ): Promise<boolean> {
    const roster = await this.enrollments.listByClassroom(
      classroomId,
      semesterId,
      ENROLLMENT_LIMIT,
    )
    return this.areEnrollmentsLocked(roster.map((row) => row.id))
  }

  async areEnrollmentsLocked(enrollmentIds: string[]): Promise<boolean> {
    if (enrollmentIds.length === 0) return false
    const locked = await this.prisma.reportCard.findFirst({
      where: {
        enrollmentId: { in: enrollmentIds },
        isPublished: true,
        deletedAt: null,
      },
      select: { id: true },
    })
    return locked !== null
  }

  async ensureEnrollmentsUnlocked(enrollmentIds: string[]): Promise<void> {
    if (await this.areEnrollmentsLocked(enrollmentIds)) {
      throw new ConflictException({
        code: CLASSROOM_LOCKED_CODE,
        message: CLASSROOM_LOCKED_MESSAGE,
      })
    }
  }

  async ensureClassroomUnlocked(
    classroomId: string,
    semesterId: string,
  ): Promise<void> {
    if (await this.isClassroomLocked(classroomId, semesterId)) {
      throw new ConflictException({
        code: CLASSROOM_LOCKED_CODE,
        message: CLASSROOM_LOCKED_MESSAGE,
      })
    }
  }

  async ensureAssignmentUnlocked(teachingAssignmentId: string): Promise<void> {
    const [assignment] = await this.academic.listTeachingAssignments([
      teachingAssignmentId,
    ])
    if (!assignment) return
    await this.ensureClassroomUnlocked(
      assignment.classroomId,
      assignment.semesterId,
    )
  }
}
