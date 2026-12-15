import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { ClassroomLockService } from '../../shared/classroom-lock/classroom-lock.service.js'
import type { Prisma } from '../../generated/prisma/client.js'
import {
  COCURRICULAR_DIMENSION_LABELS,
  COCURRICULAR_MANAGE,
  COCURRICULAR_MANAGE_ALL,
  type CocurricularLevel,
} from '../cocurricular.constants.js'

export interface CocurricularCaller {
  id: string
  permissions: string[]
}

export interface CocurricularClassroom {
  id: string
  code: string
  gradeId: string | null
  gradeName: string | null
  gradeLevel: number | null
  activityCount: number
  canManage: boolean
}

export interface CocurricularActivityRow {
  id: string
  dimension: string
  description: string
  canEdit: boolean
  submittedAt: string | null
  hasUnsentChanges: boolean
}

export interface CocurricularStudentRow {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  studentGender: string | null
  levels: Record<string, CocurricularLevel>
}

export interface CocurricularDetail {
  classroomId: string
  semesterId: string
  canManage: boolean
  isLocked: boolean
  activities: CocurricularActivityRow[]
  students: CocurricularStudentRow[]
}

export interface ActivityInput {
  dimension: string
  description: string
}

export interface LevelInput {
  enrollmentId: string
  level: CocurricularLevel | null
}

interface Access {
  canRead: boolean
  canManage: boolean
  manageAll: boolean
}

@Injectable()
export class CocurricularUseCases {
  constructor(
    private readonly prisma: PrismaService,
    private readonly academic: IAcademicLookupPort,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly enrollments: IEnrollmentLookupPort,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async classrooms(
    caller: CocurricularCaller,
    semesterId?: string,
    mineOnly = false,
  ): Promise<CocurricularClassroom[]> {
    const semester = await this.semesterIdOf(semesterId)
    const manageAll = caller.permissions.includes(COCURRICULAR_MANAGE_ALL)
    const employeeId = await this.employees.findEmployeeIdByUserId(caller.id)

    const assigned = employeeId
      ? await this.prisma.cocurricularTeacher.findMany({
          where: { employeeId, semesterId: semester },
          select: { classroomId: true },
        })
      : []
    const assignedIds = new Set(assigned.map((row) => row.classroomId))

    const supervised =
      !mineOnly && employeeId
        ? await this.academic.listSupervisedClassrooms(employeeId, semester)
        : []
    const all =
      !mineOnly && manageAll
        ? await this.academic.listSemesterClassrooms(semester)
        : []

    const byId = new Map(
      [...supervised, ...all].map((classroom) => [classroom.id, classroom]),
    )
    const missing = [...assignedIds].filter((id) => !byId.has(id))
    for (const classroom of await this.academic.listClassrooms(missing)) {
      byId.set(classroom.id, {
        id: classroom.id,
        code: classroom.code ?? '',
        name: classroom.name ?? null,
        gradeId: classroom.gradeId ?? null,
        gradeName: classroom.gradeName ?? null,
        gradeLevel: classroom.gradeLevel ?? null,
      })
    }

    const counts = await this.prisma.cocurricularActivity.groupBy({
      by: ['classroomId'],
      where: {
        semesterId: semester,
        classroomId: { in: [...byId.keys()] },
        deletedAt: null,
      },
      _count: { _all: true },
    })
    const countOf = new Map(counts.map((c) => [c.classroomId, c._count._all]))

    return [...byId.values()]
      .map((classroom) => ({
        id: classroom.id,
        code: classroom.code,
        gradeId: classroom.gradeId,
        gradeName: classroom.gradeName,
        gradeLevel: classroom.gradeLevel,
        activityCount: countOf.get(classroom.id) ?? 0,
        canManage:
          caller.permissions.includes(COCURRICULAR_MANAGE) &&
          (manageAll || assignedIds.has(classroom.id)),
      }))
      .sort((a, b) => a.code.localeCompare(b.code, 'id', { numeric: true }))
  }

  async detail(
    caller: CocurricularCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<CocurricularDetail> {
    const semester = await this.semesterIdOf(semesterId)
    const access = await this.accessOf(caller, classroomId, semester)
    if (!access.canRead) {
      throw new ForbiddenException('Anda tidak memiliki akses ke kelas ini')
    }

    const activities = await this.prisma.cocurricularActivity.findMany({
      where: { classroomId, semesterId: semester, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    })
    const enrollments = await this.enrollments.listByClassroom(
      classroomId,
      semester,
      2000,
    )
    const isLocked = await this.classroomLock.areEnrollmentsLocked(
      enrollments.map((enrollment) => enrollment.id),
    )
    const scores = activities.length
      ? await this.prisma.cocurricularScore.findMany({
          where: { activityId: { in: activities.map((a) => a.id) } },
        })
      : []
    const levelsOf = new Map<string, Record<string, CocurricularLevel>>()
    const scoredCountByActivity = new Map<string, number>()
    for (const score of scores) {
      const row = levelsOf.get(score.enrollmentId) ?? {}
      row[score.activityId] = score.level as CocurricularLevel
      levelsOf.set(score.enrollmentId, row)
      scoredCountByActivity.set(
        score.activityId,
        (scoredCountByActivity.get(score.activityId) ?? 0) + 1,
      )
    }

    return {
      classroomId,
      semesterId: semester,
      canManage: access.canManage,
      isLocked,
      activities: activities.map((activity) => ({
        id: activity.id,
        dimension: activity.dimension,
        description: activity.description,
        canEdit: access.manageAll || activity.createdByUserId === caller.id,
        submittedAt: activity.submittedAt
          ? activity.submittedAt.toISOString()
          : null,
        hasUnsentChanges:
          activity.submittedAt === null
            ? (scoredCountByActivity.get(activity.id) ?? 0) > 0
            : activity.scoresUpdatedAt !== null &&
              activity.scoresUpdatedAt.getTime() >
                activity.submittedAt.getTime(),
      })),
      students: enrollments
        .map((enrollment) => ({
          enrollmentId: enrollment.id,
          studentName: enrollment.studentName,
          studentNis: enrollment.studentNis,
          studentNisn: enrollment.studentNisn,
          studentGender: enrollment.studentGender ?? null,
          levels: levelsOf.get(enrollment.id) ?? {},
        }))
        .sort((a, b) =>
          (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id'),
        ),
    }
  }

  async createActivity(
    caller: CocurricularCaller,
    classroomId: string,
    input: ActivityInput,
    semesterId?: string,
  ): Promise<CocurricularDetail> {
    const semester = await this.semesterIdOf(semesterId)
    this.checkDimension(input.dimension)
    const access = await this.accessOf(caller, classroomId, semester)
    if (!access.canManage) throw this.denied()
    await this.classroomLock.ensureClassroomUnlocked(classroomId, semester)
    await this.prisma.cocurricularActivity.create({
      data: {
        classroomId,
        semesterId: semester,
        dimension: input.dimension,
        description: input.description.trim(),
        createdByUserId: caller.id,
      },
    })
    return this.detail(caller, classroomId, semester)
  }

  async updateActivity(
    caller: CocurricularCaller,
    id: string,
    input: Partial<ActivityInput>,
  ): Promise<CocurricularDetail> {
    const activity = await this.activityOf(id)
    await this.assertCanEdit(caller, activity)
    await this.classroomLock.ensureClassroomUnlocked(
      activity.classroomId,
      activity.semesterId,
    )
    if (input.dimension !== undefined) this.checkDimension(input.dimension)
    await this.prisma.cocurricularActivity.update({
      where: { id },
      data: {
        ...(input.dimension !== undefined && { dimension: input.dimension }),
        ...(input.description !== undefined && {
          description: input.description.trim(),
        }),
        ...(activity.submittedAt !== null && { scoresUpdatedAt: new Date() }),
      },
    })
    return this.detail(caller, activity.classroomId, activity.semesterId)
  }

  async deleteActivity(
    caller: CocurricularCaller,
    id: string,
  ): Promise<CocurricularDetail> {
    const activity = await this.activityOf(id)
    await this.assertCanEdit(caller, activity)
    await this.classroomLock.ensureClassroomUnlocked(
      activity.classroomId,
      activity.semesterId,
    )
    await this.prisma.cocurricularActivity.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
    return this.detail(caller, activity.classroomId, activity.semesterId)
  }

  async saveScores(
    caller: CocurricularCaller,
    id: string,
    input: LevelInput[],
  ): Promise<CocurricularDetail> {
    const activity = await this.activityOf(id)
    const access = await this.accessOf(
      caller,
      activity.classroomId,
      activity.semesterId,
    )
    if (!access.canManage) throw this.denied()
    await this.classroomLock.ensureClassroomUnlocked(
      activity.classroomId,
      activity.semesterId,
    )

    const members = new Set(
      (
        await this.enrollments.listByClassroom(
          activity.classroomId,
          activity.semesterId,
          2000,
        )
      ).map((enrollment) => enrollment.id),
    )
    if (input.some((row) => !members.has(row.enrollmentId))) {
      throw new BadRequestException(
        'Nilai hanya bisa diisi untuk siswa di kelas ini',
      )
    }

    await this.prisma.$transaction([
      ...input.map((row) =>
        row.level === null
          ? this.prisma.cocurricularScore.deleteMany({
              where: { activityId: id, enrollmentId: row.enrollmentId },
            })
          : this.prisma.cocurricularScore.upsert({
              where: {
                activityId_enrollmentId: {
                  activityId: id,
                  enrollmentId: row.enrollmentId,
                },
              },
              create: {
                activityId: id,
                enrollmentId: row.enrollmentId,
                level: row.level,
              },
              update: { level: row.level },
            }),
      ),
      this.prisma.cocurricularActivity.update({
        where: { id },
        data: { scoresUpdatedAt: new Date() },
      }),
    ])
    return this.detail(caller, activity.classroomId, activity.semesterId)
  }

  async submitActivity(
    caller: CocurricularCaller,
    id: string,
  ): Promise<CocurricularDetail> {
    const activity = await this.activityOf(id)
    const access = await this.accessOf(
      caller,
      activity.classroomId,
      activity.semesterId,
    )
    if (!access.canManage) throw this.denied()
    await this.classroomLock.ensureClassroomUnlocked(
      activity.classroomId,
      activity.semesterId,
    )
    const scores = await this.prisma.cocurricularScore.findMany({
      where: { activityId: id },
    })
    if (scores.length === 0) {
      throw new BadRequestException(
        'Belum ada nilai siswa untuk dikirim pada kegiatan ini',
      )
    }
    const now = new Date()
    const snapshot = Object.fromEntries(
      scores.map((score) => [score.enrollmentId, score.level]),
    ) as unknown as Prisma.InputJsonValue
    await this.prisma.cocurricularActivity.update({
      where: { id },
      data: {
        submittedAt: now,
        submittedById: caller.id,
        scoresUpdatedAt: now,
        submittedScores: snapshot,
      },
    })
    return this.detail(caller, activity.classroomId, activity.semesterId)
  }

  async submitClassroom(
    caller: CocurricularCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<CocurricularDetail> {
    const semester = await this.semesterIdOf(semesterId)
    const access = await this.accessOf(caller, classroomId, semester)
    if (!access.canManage) throw this.denied()
    await this.classroomLock.ensureClassroomUnlocked(classroomId, semester)
    const activities = await this.prisma.cocurricularActivity.findMany({
      where: { classroomId, semesterId: semester, deletedAt: null },
    })
    const scores = activities.length
      ? await this.prisma.cocurricularScore.findMany({
          where: { activityId: { in: activities.map((a) => a.id) } },
        })
      : []
    const scoresByActivity = new Map<string, typeof scores>()
    for (const score of scores) {
      const list = scoresByActivity.get(score.activityId) ?? []
      list.push(score)
      scoresByActivity.set(score.activityId, list)
    }
    const ready = activities.filter(
      (activity) => (scoresByActivity.get(activity.id)?.length ?? 0) > 0,
    )
    if (ready.length === 0) {
      throw new BadRequestException(
        'Belum ada nilai kokurikuler yang diisi untuk dikirim',
      )
    }
    const now = new Date()
    await this.prisma.$transaction(
      ready.map((activity) => {
        const snapshot = Object.fromEntries(
          (scoresByActivity.get(activity.id) ?? []).map((score) => [
            score.enrollmentId,
            score.level,
          ]),
        ) as unknown as Prisma.InputJsonValue
        return this.prisma.cocurricularActivity.update({
          where: { id: activity.id },
          data: {
            submittedAt: now,
            submittedById: caller.id,
            scoresUpdatedAt: now,
            submittedScores: snapshot,
          },
        })
      }),
    )
    return this.detail(caller, classroomId, semester)
  }

  async teachers(
    caller: CocurricularCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<string[]> {
    const semester = await this.semesterIdOf(semesterId)
    this.assertManageAll(caller)
    return (
      await this.prisma.cocurricularTeacher.findMany({
        where: { classroomId, semesterId: semester },
        select: { employeeId: true },
      })
    ).map((row) => row.employeeId)
  }

  async setTeachers(
    caller: CocurricularCaller,
    classroomId: string,
    employeeIds: string[],
    semesterId?: string,
  ): Promise<string[]> {
    const semester = await this.semesterIdOf(semesterId)
    this.assertManageAll(caller)
    const unique = [...new Set(employeeIds)]
    for (const employeeId of unique) {
      if (!(await this.employees.employeeExists(employeeId))) {
        throw new BadRequestException('Guru tidak ditemukan')
      }
    }
    await this.prisma.$transaction([
      this.prisma.cocurricularTeacher.deleteMany({
        where: {
          classroomId,
          semesterId: semester,
          employeeId: { notIn: unique },
        },
      }),
      ...unique.map((employeeId) =>
        this.prisma.cocurricularTeacher.upsert({
          where: {
            classroomId_semesterId_employeeId: {
              classroomId,
              semesterId: semester,
              employeeId,
            },
          },
          create: { classroomId, semesterId: semester, employeeId },
          update: {},
        }),
      ),
    ])
    return unique
  }

  private async accessOf(
    caller: CocurricularCaller,
    classroomId: string,
    semesterId: string,
  ): Promise<Access> {
    const manageAll = caller.permissions.includes(COCURRICULAR_MANAGE_ALL)
    if (manageAll) return { canRead: true, canManage: true, manageAll }
    const employeeId = await this.employees.findEmployeeIdByUserId(caller.id)
    if (!employeeId) return { canRead: false, canManage: false, manageAll }
    const assigned =
      (await this.prisma.cocurricularTeacher.count({
        where: { classroomId, semesterId, employeeId },
      })) > 0
    const supervises = await this.academic.supervisesClassroom(
      employeeId,
      classroomId,
      semesterId,
    )
    return {
      canRead: assigned || supervises,
      canManage: assigned && caller.permissions.includes(COCURRICULAR_MANAGE),
      manageAll,
    }
  }

  private async assertCanEdit(
    caller: CocurricularCaller,
    activity: {
      classroomId: string
      semesterId: string
      createdByUserId: string
    },
  ): Promise<void> {
    const access = await this.accessOf(
      caller,
      activity.classroomId,
      activity.semesterId,
    )
    if (!access.canManage) throw this.denied()
    if (!access.manageAll && activity.createdByUserId !== caller.id) {
      throw new ForbiddenException(
        'Hanya pembuat kegiatan yang dapat mengubah atau menghapusnya',
      )
    }
  }

  private assertManageAll(caller: CocurricularCaller): void {
    if (!caller.permissions.includes(COCURRICULAR_MANAGE_ALL)) {
      throw new ForbiddenException(
        'Hanya pengelola kokurikuler yang dapat menugaskan guru',
      )
    }
  }

  private denied(): ForbiddenException {
    return new ForbiddenException(
      'Hanya guru yang ditugaskan di kelas ini yang dapat mengisi kokurikuler',
    )
  }

  private checkDimension(dimension: string): void {
    if (!COCURRICULAR_DIMENSION_LABELS.includes(dimension)) {
      throw new BadRequestException('Dimensi kokurikuler tidak dikenal')
    }
  }

  private async activityOf(id: string) {
    const activity = await this.prisma.cocurricularActivity.findFirst({
      where: { id, deletedAt: null },
    })
    if (!activity) throw new NotFoundException('Kegiatan tidak ditemukan')
    return activity
  }

  private async semesterIdOf(semesterId?: string): Promise<string> {
    if (semesterId) return semesterId
    const active = await this.academic.findActiveSemester()
    if (!active) throw new NotFoundException('No active semester found')
    return active.id
  }
}
