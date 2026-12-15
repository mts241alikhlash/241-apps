import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  cocurricularsByEnrollment,
  type RaporCocurricular,
} from '../../../../cocurricular/application/cocurriculars-by-enrollment.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IProfileLookupPort } from '../../../../platform/profile-lookup/profile-lookup.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IAttendanceRepository } from '../../../../attendance/domain/repositories/attendance.repository.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import { HOMEROOM_ENROLLMENT_LIMIT } from '../../../constants/homeroom.constants.js'
import {
  emptyHomeroomRecordValues,
  type HomeroomRecordValues,
} from '../../../domain/homeroom-record.types.js'
import { IHomeroomRecordRepository } from '../../../domain/repositories/homeroom-record.repository.js'
import {
  HomeroomAccessService,
  type HomeroomCaller,
} from '../../services/homeroom-access.service.js'
import {
  achievementsByEnrollment,
  type RaporAchievement,
} from '../../services/achievements-by-enrollment.js'
import { resolveHomeroomSemester } from '../../services/resolve-homeroom-semester.js'

export interface HomeroomStudentData extends Omit<
  HomeroomRecordValues,
  'sickDays' | 'excusedDays' | 'absentDays'
> {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  gender: 'MALE' | 'FEMALE' | null
  birthPlace: string | null
  birthDate: string | null
  achievements: RaporAchievement[]
  cocurriculars: RaporCocurricular[]
  sickDays: number
  excusedDays: number
  absentDays: number
}

export interface HomeroomData {
  classroomId: string
  semesterId: string
  isEvenSemester: boolean
  isLocked: boolean
  cocurricularActivityCount: number
  students: HomeroomStudentData[]
}

@Injectable()
export class GetHomeroomDataUseCase {
  constructor(
    private readonly access: HomeroomAccessService,
    private readonly academic: IAcademicLookupPort,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly records: IHomeroomRecordRepository,
    private readonly attendance: IAttendanceRepository,
    private readonly profiles: IProfileLookupPort,
    private readonly prisma: PrismaService,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<HomeroomData> {
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    await this.access.ensure(caller, classroomId, semester.id, 'read')

    const enrollments = await this.enrollmentLookup.listByClassroom(
      classroomId,
      semester.id,
      HOMEROOM_ENROLLMENT_LIMIT,
    )
    const saved = new Map(
      (
        await this.records.findByEnrollmentIds(enrollments.map((e) => e.id))
      ).map((record) => [record.enrollmentId, record]),
    )

    const achievements = await achievementsByEnrollment(
      this.academic,
      semester.id,
      enrollments.map((e) => e.id),
    )

    const cocurriculars = await cocurricularsByEnrollment(
      this.prisma,
      classroomId,
      semester.id,
      enrollments.map((e) => e.id),
    )
    const cocurricularActivityCount =
      await this.prisma.cocurricularActivity.count({
        where: {
          classroomId,
          semesterId: semester.id,
          submittedAt: { not: null },
          deletedAt: null,
        },
      })
    const isLocked = await this.classroomLock.areEnrollmentsLocked(
      enrollments.map((e) => e.id),
    )

    const profileOf = new Map(
      (
        await this.profiles.findByUserIds(
          enrollments
            .map((e) => e.studentUserId)
            .filter((id): id is string => Boolean(id)),
        )
      ).map((profile) => [profile.userId, profile]),
    )

    const students: HomeroomStudentData[] = []
    for (const enrollment of enrollments) {
      const profile = profileOf.get(enrollment.studentUserId ?? '')
      const record = saved.get(enrollment.id) ?? {
        enrollmentId: enrollment.id,
        ...emptyHomeroomRecordValues(),
      }
      const absence = {
        sickDays: record.sickDays,
        excusedDays: record.excusedDays,
        absentDays: record.absentDays,
      }
      const fromAttendance =
        absence.sickDays === null ||
        absence.excusedDays === null ||
        absence.absentDays === null
          ? await this.attendance.getStatusCounts(enrollment.id)
          : null

      students.push({
        ...record,
        enrollmentId: enrollment.id,
        studentName: enrollment.studentName,
        studentNis: enrollment.studentNis,
        studentNisn: enrollment.studentNisn,
        gender: profile?.gender ?? null,
        birthPlace: profile?.birthPlace ?? null,
        birthDate: profile?.birthDate ?? null,
        achievements: achievements.get(enrollment.id) ?? [],
        cocurriculars: cocurriculars.get(enrollment.id) ?? [],
        sickDays: absence.sickDays ?? fromAttendance?.sick ?? 0,
        excusedDays: absence.excusedDays ?? fromAttendance?.excused ?? 0,
        absentDays: absence.absentDays ?? fromAttendance?.absent ?? 0,
      })
    }

    students.sort((a, b) =>
      (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id'),
    )

    return {
      classroomId,
      semesterId: semester.id,
      isEvenSemester: semester.isEven,
      isLocked,
      cocurricularActivityCount,
      students,
    }
  }
}
