import { Injectable, NotFoundException } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IEnrollmentLookupPort } from '../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IAttendanceRepository } from '../../../attendance/domain/repositories/attendance.repository.js'
import { IStudentScoreRepository } from '../../../assessment/domain/repositories/student-score.repository.js'
import { resolveDefaultPassingScore } from '../../../homeroom/application/services/resolve-default-passing-score.js'
import { calculateSubjectGrades } from '../../../report-card/application/services/calculate-subject-grades.js'
import { groupScoresBySubject } from '../../../report-card/application/services/group-scores-by-subject.js'
import {
  HOMEROOM_ENROLLMENT_LIMIT,
  HOMEROOM_ENROLLMENT_NOT_IN_CLASS_MESSAGE,
} from '../../../homeroom/constants/homeroom.constants.js'
import {
  emptyHomeroomRecordValues,
  type HomeroomRecordValues,
} from '../../../homeroom/domain/homeroom-record.types.js'
import { IHomeroomRecordRepository } from '../../../homeroom/domain/repositories/homeroom-record.repository.js'
import {
  HomeroomAccessService,
  type HomeroomCaller,
} from '../../../homeroom/application/services/homeroom-access.service.js'
import { achievementsByEnrollment } from '../../../homeroom/application/services/achievements-by-enrollment.js'
import { resolveHomeroomSemester } from '../../../homeroom/application/services/resolve-homeroom-semester.js'
import { resolveSigners } from '../../../homeroom/application/services/resolve-signers.js'
import { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import { IProfileLookupPort } from '../../../platform/profile-lookup/profile-lookup.port.js'
import type {
  RaporPrintData,
  RaporStudentInput,
  ScalePredicate,
} from '../../domain/rapor-format.types.js'
import type { SubjectPlacement } from '../services/arrange-rapor-subjects.js'
import { assembleRapor } from '../services/assemble-rapor.js'
import { numberToIndonesianWords } from '../services/number-to-indonesian-words.js'
import { GetRaporFormatSettingsUseCase } from './rapor-settings.use-case.js'

const CLASS_NOT_FOUND_MESSAGE = 'Classroom not found'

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
    private readonly employeeNumbers: IEmployeeIdentityReadPort,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly studentScores: IStudentScoreRepository,
    private readonly records: IHomeroomRecordRepository,
    private readonly attendance: IAttendanceRepository,
    private readonly getSettings: GetRaporFormatSettingsUseCase,
    private readonly profiles: IProfileLookupPort,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
    enrollmentId?: string,
  ): Promise<RaporPrintData> {
    const defaultPassingScore = await resolveDefaultPassingScore(this.academic)
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    await this.access.ensure(caller, classroomId, semester.id, 'read')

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

    const students: RaporStudentInput[] = []
    for (const enrollment of enrollments) {
      const scores = await this.studentScores.findAllForReportCard(
        enrollment.id,
      )
      const subjects = calculateSubjectGrades(
        groupScoresBySubject(
          scores,
          (assignment) => assignment.passingScore ?? defaultPassingScore,
        ),
      )
      const record: HomeroomRecordValues = savedRecords.has(enrollment.id)
        ? (savedRecords.get(enrollment.id) as HomeroomRecordValues)
        : emptyHomeroomRecordValues()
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
        subjects: subjects.map((s) => ({
          subjectId: s.subjectId,
          name: s.name,
          code: s.code || null,
          scoreValue: s.scoreValue,
          predicate: s.predicate as ScalePredicate,
          description: s.description,
        })),
        absence: {
          sickDays: record.sickDays ?? counts?.sick ?? 0,
          excusedDays: record.excusedDays ?? counts?.excused ?? 0,
          absentDays: record.absentDays ?? counts?.absent ?? 0,
        },
        record,
        achievements: achievements.get(enrollment.id) ?? [],
      })
    }
    students.sort((a, b) => a.studentName.localeCompare(b.studentName, 'id'))

    const layouts = new Map<string, SubjectPlacement>(
      (classroom.gradeId
        ? await this.academic.listSubjectLayout(classroom.gradeId)
        : []
      ).map((entry) => [
        entry.subjectId,
        {
          parentLabel: entry.parentLabel,
          sortOrder: entry.sortOrder,
        },
      ]),
    )
    const settings = await this.getSettings.execute()
    const signers = await resolveSigners(
      this.academic,
      this.profiles,
      this.employeeNumbers,
      classroomId,
      semester.id,
    )
    const isEven = /genap/i.test(semesterSummary?.typeName ?? '')

    const printed = assembleRapor(
      enrollmentId
        ? students.filter((s) => s.enrollmentId === enrollmentId)
        : students,
      {
        className:
          classNameWithWords(
            classroom.gradeName ?? null,
            classroom.gradeLevel ?? null,
          ) ??
          classroom.name ??
          classroom.code ??
          '-',
        semesterLabel: isEven ? '2 (Genap)' : '1 (Ganjil)',
        academicYearName: semesterSummary?.academicYearName ?? '-',
        isEvenSemester: semester.isEven,
        layouts,
        settings,
      },
    )

    return {
      classroomId,
      semesterId: semester.id,
      isEvenSemester: semester.isEven,
      settings,
      signers,
      students: printed,
    }
  }
}
