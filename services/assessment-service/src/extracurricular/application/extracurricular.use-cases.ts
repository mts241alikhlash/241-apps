import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import {
  IAcademicLookupPort,
  type ExtracurricularRoster,
} from '../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { Prisma } from '../../generated/prisma/client.js'

export const EXTRACURRICULAR_GRADES = ['A', 'B', 'C', 'D'] as const
export type ExtracurricularGrade = (typeof EXTRACURRICULAR_GRADES)[number]

export const MANAGE_ALL_SCORES = 'extracurricular-scores.manage-all'

export interface ScoreCaller {
  id: string
  permissions: string[]
}

export interface ExtracurricularScoreSummary {
  id: string
  name: string
  memberCount: number
  scoredCount: number
  canManage: boolean
}

export interface ExtracurricularScoreRow {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  studentGender: string | null
  classroomCode: string | null
  gradeName: string | null
  grade: ExtracurricularGrade | null
  description: string | null
}

export interface ScoreInput {
  enrollmentId: string
  grade: ExtracurricularGrade | null
  description: string | null
}

interface StoredExtracurricular {
  name: string
  score: number | null
  grade: string | null
  description?: string | null
}

@Injectable()
export class ExtracurricularScoreUseCases {
  constructor(
    private readonly prisma: PrismaService,
    private readonly academic: IAcademicLookupPort,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly enrollments: IEnrollmentLookupPort,
  ) {}

  async list(
    caller: ScoreCaller,
    semesterId?: string,
    mineOnly = false,
  ): Promise<ExtracurricularScoreSummary[]> {
    const semester = await this.semesterIdOf(semesterId)
    const [rosters, employeeId] = await Promise.all([
      this.academic.listExtracurricularRosters(semester),
      mineOnly
        ? this.employees.findEmployeeIdByUserId(caller.id)
        : this.employeeOf(caller),
    ])
    const scopedRosters = mineOnly
      ? rosters.filter(
          (roster) =>
            employeeId !== null && roster.supervisorEmployeeId === employeeId,
        )
      : rosters
    const scored = await this.prisma.extracurricularScore.groupBy({
      by: ['extracurricularId'],
      where: {
        semesterId: semester,
        OR: [{ grade: { not: null } }, { description: { not: null } }],
      },
      _count: { _all: true },
    })
    const scoredBy = new Map(
      scored.map((s) => [s.extracurricularId, s._count._all]),
    )
    const supervisesOnly =
      !mineOnly &&
      caller.permissions.includes('extracurricular-scores.manage') &&
      !caller.permissions.includes(MANAGE_ALL_SCORES)
    return scopedRosters
      .map((roster) => ({
        id: roster.id,
        name: roster.name,
        memberCount: roster.enrollmentIds.length,
        scoredCount: scoredBy.get(roster.id) ?? 0,
        canManage: this.canManage(caller, employeeId, roster),
      }))
      .filter((summary) => !supervisesOnly || summary.canManage)
  }

  async scores(
    id: string,
    semesterId?: string,
  ): Promise<ExtracurricularScoreRow[]> {
    const semester = await this.semesterIdOf(semesterId)
    const roster = await this.rosterOf(id, semester)
    const stored = new Map(
      (
        await this.prisma.extracurricularScore.findMany({
          where: { extracurricularId: id, semesterId: semester },
        })
      ).map((row) => [row.enrollmentId, row]),
    )
    if (roster.enrollmentIds.length === 0) return []
    const enrollments = new Map(
      (
        await this.enrollments.search({ semesterId: semester, limit: 2000 })
      ).map((e) => [e.id, e]),
    )
    const classroomIds = [
      ...new Set(
        roster.enrollmentIds
          .map((eid) => enrollments.get(eid)?.classroomId)
          .filter((cid): cid is string => Boolean(cid)),
      ),
    ]
    const classrooms = new Map(
      (await this.academic.listClassrooms(classroomIds)).map((c) => [c.id, c]),
    )
    return roster.enrollmentIds
      .map((enrollmentId) => {
        const enrollment = enrollments.get(enrollmentId)
        const score = stored.get(enrollmentId)
        return {
          enrollmentId,
          studentName: enrollment?.studentName ?? null,
          studentNis: enrollment?.studentNis ?? null,
          studentNisn: enrollment?.studentNisn ?? null,
          studentGender: enrollment?.studentGender ?? null,
          classroomCode:
            classrooms.get(enrollment?.classroomId ?? '')?.code ?? null,
          gradeName:
            classrooms.get(enrollment?.classroomId ?? '')?.gradeName ?? null,
          grade: (score?.grade as ExtracurricularGrade | null) ?? null,
          description: score?.description ?? null,
        }
      })
      .sort(
        (a, b) =>
          (a.classroomCode ?? '').localeCompare(b.classroomCode ?? '', 'id', {
            numeric: true,
          }) || (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id'),
      )
  }

  async save(
    caller: ScoreCaller,
    id: string,
    input: ScoreInput[],
    semesterId?: string,
  ): Promise<ExtracurricularScoreRow[]> {
    const semester = await this.semesterIdOf(semesterId)
    const roster = await this.rosterOf(id, semester)
    if (!this.canManage(caller, await this.employeeOf(caller), roster)) {
      throw new ForbiddenException(
        'Hanya pembina ekstrakurikuler ini yang dapat mengisi nilainya',
      )
    }
    const members = new Set(roster.enrollmentIds)
    if (input.some((row) => !members.has(row.enrollmentId))) {
      throw new BadRequestException(
        'Nilai hanya bisa diisi untuk anggota ekstrakurikuler ini',
      )
    }

    const rows = input.map((row) => ({
      enrollmentId: row.enrollmentId,
      grade: row.grade,
      description: row.description?.trim() || null,
    }))

    await this.prisma.$transaction(
      rows.map((row) =>
        this.prisma.extracurricularScore.upsert({
          where: {
            extracurricularId_enrollmentId: {
              extracurricularId: id,
              enrollmentId: row.enrollmentId,
            },
          },
          create: {
            extracurricularId: id,
            enrollmentId: row.enrollmentId,
            semesterId: semester,
            grade: row.grade,
            description: row.description,
          },
          update: { grade: row.grade, description: row.description },
        }),
      ),
    )

    await this.writeToRapor(
      roster.name,
      rows.map((row) => ({
        enrollmentId: row.enrollmentId,
        entry:
          row.grade === null && row.description === null
            ? null
            : {
                name: roster.name,
                score: null,
                grade: row.grade,
                description: row.description,
              },
      })),
    )
    return this.scores(id, semester)
  }

  private canManage(
    caller: ScoreCaller,
    employeeId: string | null,
    roster: ExtracurricularRoster,
  ): boolean {
    if (caller.permissions.includes(MANAGE_ALL_SCORES)) return true
    return (
      caller.permissions.includes('extracurricular-scores.manage') &&
      employeeId !== null &&
      roster.supervisorEmployeeId === employeeId
    )
  }

  private async employeeOf(caller: ScoreCaller): Promise<string | null> {
    if (caller.permissions.includes(MANAGE_ALL_SCORES)) return null
    return this.employees.findEmployeeIdByUserId(caller.id)
  }

  private async semesterIdOf(semesterId?: string): Promise<string> {
    if (semesterId) return semesterId
    const active = await this.academic.findActiveSemester()
    if (!active) throw new NotFoundException('No active semester found')
    return active.id
  }

  private async rosterOf(
    id: string,
    semesterId: string,
  ): Promise<ExtracurricularRoster> {
    const roster = (
      await this.academic.listExtracurricularRosters(semesterId)
    ).find((r) => r.id === id)
    if (!roster) throw new NotFoundException('Extracurricular not found')
    return roster
  }

  private async writeToRapor(
    name: string,
    changes: { enrollmentId: string; entry: StoredExtracurricular | null }[],
  ): Promise<void> {
    if (changes.length === 0) return
    const key = name.trim().toLowerCase()
    const records = new Map(
      (
        await this.prisma.homeroomRecord.findMany({
          where: { enrollmentId: { in: changes.map((c) => c.enrollmentId) } },
        })
      ).map((r) => [r.enrollmentId, r]),
    )
    await this.prisma.$transaction(
      changes.map(({ enrollmentId, entry }) => {
        const current = (records.get(enrollmentId)?.extracurriculars ??
          []) as unknown as StoredExtracurricular[]
        const others = current.filter(
          (item) => item.name.trim().toLowerCase() !== key,
        )
        const next = (entry
          ? [...others, entry]
          : others) as unknown as Prisma.InputJsonValue
        return this.prisma.homeroomRecord.upsert({
          where: { enrollmentId },
          create: { enrollmentId, extracurriculars: next },
          update: { extracurriculars: next },
        })
      }),
    )
  }
}
