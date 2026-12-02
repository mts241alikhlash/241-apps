import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../core/database/prisma.service.js'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IEnrollmentLookupPort } from '../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IAttendanceRepository } from '../../../attendance/domain/repositories/attendance.repository.js'
import { IStudentScoreRepository } from '../../../assessment/domain/repositories/student-score.repository.js'
import { resolveDefaultPassingScore } from '../../../homeroom/application/services/resolve-default-passing-score.js'
import { createEnrollmentGrader } from '../../../report-card/application/services/create-enrollment-grader.js'
import {
  HOMEROOM_ENROLLMENT_LIMIT,
  HOMEROOM_ENROLLMENT_NOT_IN_CLASS_MESSAGE,
} from '../../../homeroom/constants/homeroom.constants.js'
import {
  emptyHomeroomRecordValues,
  type HomeroomRecordValues,
  type PredicateLetter,
} from '../../../homeroom/domain/homeroom-record.types.js'
import { IHomeroomRecordRepository } from '../../../homeroom/domain/repositories/homeroom-record.repository.js'
import {
  HomeroomAccessService,
  type HomeroomCaller,
} from '../../../homeroom/application/services/homeroom-access.service.js'
import { cocurricularsByEnrollment } from '../../../cocurricular/application/cocurriculars-by-enrollment.js'
import { achievementsByEnrollment } from '../../../homeroom/application/services/achievements-by-enrollment.js'
import { resolveHomeroomSemester } from '../../../homeroom/application/services/resolve-homeroom-semester.js'
import { resolveSigners } from '../../../homeroom/application/services/resolve-signers.js'
import { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import {
  IStudentBiodataPort,
  type StudentBiodataSummary,
} from '../../../platform/student-biodata/student-biodata.port.js'
import {
  IProfileLookupPort,
  type ProfileSummary,
} from '../../../platform/profile-lookup/profile-lookup.port.js'
import {
  EMPTY_BIODATA,
  type PrintedStudent,
  type RaporPrintData,
  type RaporStudentInput,
  type RekapScores,
  type StudentBiodata,
  type ScalePredicate,
} from '../../domain/rapor-format.types.js'
import type { SubjectPlacement } from '../services/arrange-rapor-subjects.js'
import { assembleRapor } from '../services/assemble-rapor.js'
import { numberToIndonesianWords } from '../services/number-to-indonesian-words.js'
import { GetRaporFormatSettingsUseCase } from './rapor-settings.use-case.js'

const CLASS_NOT_FOUND_MESSAGE = 'Classroom not found'

export function phaseOfGradeLevel(level: number | null): string | null {
  if (level === null) return null
  if (level <= 2) return 'A'
  if (level <= 4) return 'B'
  if (level <= 6) return 'C'
  if (level <= 9) return 'D'
  if (level === 10) return 'E'
  return 'F'
}

function biodataOf(
  profile: ProfileSummary | undefined,
  student: StudentBiodataSummary | undefined,
  address: string | undefined,
): StudentBiodata {
  return {
    ...EMPTY_BIODATA,
    birthPlace: profile?.birthPlace ?? null,
    birthDate: profile?.birthDate ?? null,
    gender: profile
      ? profile.gender === 'FEMALE'
        ? 'Perempuan'
        : 'Laki-laki'
      : null,
    phone: profile?.phone ?? null,
    religion: profile?.religionName ?? null,
    address: address ?? null,
    familyStatus: student?.familyStatus ?? null,
    childOrder: student?.childOrder ?? null,
    previousSchool: student?.previousSchoolName ?? null,
    admittedGrade: student?.admittedGradeName ?? null,
    admittedAt: student?.admittedAt ?? null,
    fatherName: student?.father?.name ?? null,
    motherName: student?.mother?.name ?? null,
    fatherJob: student?.father?.occupation ?? null,
    motherJob: student?.mother?.occupation ?? null,
    parentAddress: address ?? null,
    guardianName: student?.guardian?.name ?? null,
    guardianJob: student?.guardian?.occupation ?? null,
    guardianAddress: student?.guardian ? (address ?? null) : null,
  }
}

export function classNameWithWords(
  gradeName: string | null,
  gradeLevel: number | null,
): string | null {
  if (!gradeName) return null
  if (gradeLevel === null || gradeLevel < 0 || gradeLevel > 100)
    return gradeName
  const words = numberToIndonesianWords(gradeLevel)
  return `${gradeName} (${words.charAt(0).toUpperCase()}${words.slice(1)})`
}

@Injectable()
export class BuildRaporDataUseCase {
  constructor(
    private readonly access: HomeroomAccessService,
    private readonly academic: IAcademicLookupPort,
    private readonly prisma: PrismaService,
    private readonly employeeNumbers: IEmployeeIdentityReadPort,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly studentScores: IStudentScoreRepository,
    private readonly records: IHomeroomRecordRepository,
    private readonly attendance: IAttendanceRepository,
    private readonly getSettings: GetRaporFormatSettingsUseCase,
    private readonly profiles: IProfileLookupPort,
    private readonly biodata: IStudentBiodataPort,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
    enrollmentId?: string,
    part = 'rapor',
  ): Promise<RaporPrintData> {
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    await this.access.ensure(caller, classroomId, semester.id, 'read')
    const live = await this.buildLive(
      classroomId,
      semester.id,
      enrollmentId,
      part,
    )
    return { ...live, students: await this.applyPublished(live.students) }
  }

  private async applyPublished(
    students: PrintedStudent[],
  ): Promise<PrintedStudent[]> {
    const cards = await this.prisma.reportCard.findMany({
      where: {
        enrollmentId: { in: students.map((s) => s.enrollmentId) },
        isPublished: true,
        deletedAt: null,
      },
      select: { enrollmentId: true, raporSnapshot: true },
    })
    const cardOf = new Map(cards.map((c) => [c.enrollmentId, c]))
    return students.map((student) => {
      const card = cardOf.get(student.enrollmentId)
      if (!card) return student
      if (!card.raporSnapshot) return { ...student, isDraft: false }
      return {
        ...(card.raporSnapshot as unknown as PrintedStudent),
        isDraft: false,
        biodata: student.biodata,
      }
    })
  }

  async buildLive(
    classroomId: string,
    semesterId?: string,
    enrollmentId?: string,
    part = 'rapor',
  ): Promise<RaporPrintData> {
    const gradeEnrollment = createEnrollmentGrader(
      this.academic,
      await resolveDefaultPassingScore(this.academic),
    )
    const semester = await resolveHomeroomSemester(this.academic, semesterId)

    const [classroom] = await this.academic.listClassrooms([classroomId])
    if (!classroom) throw new NotFoundException(CLASS_NOT_FOUND_MESSAGE)
    const semesterSummary = await this.academic.findSemester(semester.id)

    const enrollments = await this.enrollmentLookup.listByClassroom(
      classroomId,
      semester.id,
      HOMEROOM_ENROLLMENT_LIMIT,
    )
    if (enrollmentId && !enrollments.some((e) => e.id === enrollmentId)) {
      throw new NotFoundException(HOMEROOM_ENROLLMENT_NOT_IN_CLASS_MESSAGE)
    }

    const savedRecords = new Map(
      (
        await this.records.findByEnrollmentIds(enrollments.map((e) => e.id))
      ).map((record) => [record.enrollmentId, record]),
    )

    const achievements = await achievementsByEnrollment(
      this.academic,
      semester.id,
      enrollments.map((e) => e.id),
    )

    const enrollmentIds = enrollments.map((e) => e.id)
    const cocurriculars = await cocurricularsByEnrollment(
      this.prisma,
      classroomId,
      semester.id,
      enrollmentIds,
    )
    const [rosters, extracurricularScores] = await Promise.all([
      this.academic.listExtracurricularRosters(semester.id),
      this.prisma.extracurricularScore.findMany({
        where: { semesterId: semester.id, enrollmentId: { in: enrollmentIds } },
      }),
    ])
    const extracurricularScoreOf = new Map(
      extracurricularScores.map((row) => [
        `${row.extracurricularId}:${row.enrollmentId}`,
        row,
      ]),
    )

    const levelOfClassroom = new Map<string, number | null>()
    const kindOfSemester = new Map<string, 'ganjil' | 'genap'>()
    const rekapOf = async (studentId: string): Promise<RekapScores> => {
      const history = await this.enrollmentLookup.search({
        studentId,
        limit: 50,
      })
      const missingClassrooms = [
        ...new Set(history.map((h) => h.classroomId)),
      ].filter((id) => !levelOfClassroom.has(id))
      for (const row of await this.academic.listClassrooms(missingClassrooms))
        levelOfClassroom.set(row.id, row.gradeLevel ?? null)
      const missingSemesters = [
        ...new Set(history.map((h) => h.semesterId)),
      ].filter((id) => !kindOfSemester.has(id))
      for (const row of await this.academic.listSemesters(missingSemesters))
        kindOfSemester.set(
          row.id,
          /genap/i.test(row.typeName ?? '') ? 'genap' : 'ganjil',
        )
      const published = new Set(
        (
          await this.prisma.reportCard.findMany({
            where: {
              enrollmentId: { in: history.map((h) => h.id) },
              isPublished: true,
              deletedAt: null,
            },
            select: { enrollmentId: true },
          })
        ).map((card) => card.enrollmentId),
      )
      const result: RekapScores = {}
      for (const past of history) {
        if (!published.has(past.id)) continue
        const level = levelOfClassroom.get(past.classroomId)
        const kind = kindOfSemester.get(past.semesterId)
        if (level == null || !kind) continue
        const pastScores = await gradeEnrollment(
          await this.studentScores.findAllForReportCard(past.id),
        )
        for (const row of pastScores) {
          result[row.subjectId] = {
            ...result[row.subjectId],
            [`${level}-${kind}`]: row.scoreValue,
          }
        }
      }
      return result
    }

    const userIds = enrollments
      .map((e) => e.studentUserId)
      .filter((id): id is string => Boolean(id))
    const identitas = part === 'identitas'
    const [profileRows, biodataRows, addressByUser] = identitas
      ? await Promise.all([
          this.profiles.findByUserIds(userIds),
          this.biodata.findByStudentIds(enrollments.map((e) => e.studentId)),
          this.biodata.findAddressesByUserIds(userIds),
        ])
      : [[], [], new Map<string, string>()]
    const profileOf = new Map(profileRows.map((p) => [p.userId, p]))
    const biodataOfStudent = new Map(biodataRows.map((b) => [b.id, b]))

    const students: RaporStudentInput[] = []
    for (const enrollment of enrollments) {
      const scores = await this.studentScores.findAllForReportCard(
        enrollment.id,
      )
      const subjects = await gradeEnrollment(scores)
      const savedRecord: HomeroomRecordValues = savedRecords.has(enrollment.id)
        ? (savedRecords.get(enrollment.id) as HomeroomRecordValues)
        : emptyHomeroomRecordValues()
      const record: HomeroomRecordValues = {
        ...savedRecord,
        extracurriculars: rosters
          .filter((roster) => roster.enrollmentIds.includes(enrollment.id))
          .map((roster) => {
            const stored = extracurricularScoreOf.get(
              `${roster.id}:${enrollment.id}`,
            )
            return {
              name: roster.name,
              score: null,
              grade: (stored?.grade as PredicateLetter | null) ?? null,
              description: stored?.description ?? null,
            }
          }),
      }
      const counts =
        record.sickDays === null ||
        record.excusedDays === null ||
        record.absentDays === null
          ? await this.attendance.getStatusCounts(enrollment.id)
          : null
      students.push({
        enrollmentId: enrollment.id,
        studentName: enrollment.studentName ?? '-',
        studentNis: enrollment.studentNis ?? '-',
        studentNisn: enrollment.studentNisn,
        subjects: subjects.map((s) => ({
          subjectId: s.subjectId,
          name: s.name,
          code: s.code || null,
          scoreValue: s.scoreValue,
          predicate: s.predicate as ScalePredicate,
          description: s.competency ?? '',
        })),
        absence: {
          sickDays: record.sickDays ?? counts?.sick ?? 0,
          excusedDays: record.excusedDays ?? counts?.excused ?? 0,
          absentDays: record.absentDays ?? counts?.absent ?? 0,
        },
        record,
        achievements: achievements.get(enrollment.id) ?? [],
        cocurriculars: cocurriculars.get(enrollment.id) ?? [],
        rekap: part === 'rekap' ? await rekapOf(enrollment.studentId) : {},
        biodata: biodataOf(
          profileOf.get(enrollment.studentUserId ?? ''),
          biodataOfStudent.get(enrollment.studentId),
          addressByUser.get(enrollment.studentUserId ?? ''),
        ),
      })
    }
    students.sort((a, b) => a.studentName.localeCompare(b.studentName, 'id'))

    const layoutRows = classroom.gradeId
      ? await this.academic.listSubjectLayout(classroom.gradeId)
      : []
    const gradeSubjects = (
      await this.academic.listSubjects(layoutRows.map((row) => row.subjectId))
    ).map((subject) => ({ subjectId: subject.id, name: subject.name }))
    const layouts = new Map<string, SubjectPlacement>(
      layoutRows.map((entry) => [
        entry.subjectId,
        {
          parentLabel: entry.parentLabel,
          sortOrder: entry.sortOrder,
        },
      ]),
    )
    const settings = await this.getSettings.execute()
    const setting = await this.academic.findSetting()
    const signers = await resolveSigners(
      this.academic,
      this.profiles,
      this.employeeNumbers,
      classroomId,
      semester.id,
    )
    const isEven = /genap/i.test(semesterSummary?.typeName ?? '')

    const assembled = assembleRapor(students, {
      className:
        classNameWithWords(
          classroom.gradeName ?? null,
          classroom.gradeLevel ?? null,
        ) ??
        classroom.name ??
        classroom.code ??
        '-',
      classCode: classroom.code ?? classroom.name ?? '-',
      phase: phaseOfGradeLevel(classroom.gradeLevel ?? null),
      semesterLabel: isEven ? '2 (Genap)' : '1 (Ganjil)',
      semesterName: isEven ? 'Genap' : 'Ganjil',
      academicYearName: semesterSummary?.academicYearName ?? '-',
      isEvenSemester: semester.isEven,
      layouts,
      gradeSubjects,
      settings,
    })
    const printed = enrollmentId
      ? assembled.filter((s) => s.enrollmentId === enrollmentId)
      : assembled

    return {
      school: {
        name: setting?.schoolName ?? null,
        addressLines: (setting?.schoolAddress ?? '')
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line !== ''),
      },
      classroomId,
      semesterId: semester.id,
      isEvenSemester: semester.isEven,
      settings,
      signers,
      students: printed,
    }
  }
}
