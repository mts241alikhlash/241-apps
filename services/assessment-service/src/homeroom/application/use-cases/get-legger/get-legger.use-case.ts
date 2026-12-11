import { Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IAttendanceRepository } from '../../../../attendance/domain/repositories/attendance.repository.js'
import { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
import { resolveDefaultPassingScore } from '../../services/resolve-default-passing-score.js'
import {
  calculateSubjectGrades,
  classAverages,
} from '../../../../report-card/application/services/calculate-subject-grades.js'
import { createEnrollmentGrader } from '../../../../report-card/application/services/create-enrollment-grader.js'
import { HOMEROOM_ENROLLMENT_LIMIT } from '../../../constants/homeroom.constants.js'
import {
  HomeroomAccessService,
  type HomeroomCaller,
} from '../../services/homeroom-access.service.js'
import { arrangeNilaiSubjects } from '../../../../rapor-format/application/services/nilai-structure.js'
import { resolveHomeroomSemester } from '../../services/resolve-homeroom-semester.js'

export interface LeggerSubject {
  subjectId: string
  name: string
  code: string | null
  group: string | null
}

export interface LeggerStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  scores: Record<string, number>
  total: number
  average: number | null
  rank: number | null
  absence: { sickDays: number; excusedDays: number; absentDays: number }
}

export interface Legger {
  classroomId: string
  semesterId: string
  subjects: LeggerSubject[]
  students: LeggerStudent[]
}

export function denseRank(values: (number | null)[]): (number | null)[] {
  const distinct = [
    ...new Set(values.filter((v): v is number => v !== null)),
  ].sort((a, b) => b - a)
  return values.map((value) =>
    value === null ? null : distinct.indexOf(value) + 1,
  )
}

interface LeggerRow {
  enrollment: {
    id: string
    studentName: string | null
    studentNis: string | null
  }
  subjects: ReturnType<typeof calculateSubjectGrades>
  average: number | null
  absence: LeggerStudent['absence']
}

@Injectable()
export class GetLeggerUseCase {
  constructor(
    private readonly access: HomeroomAccessService,
    private readonly academic: IAcademicLookupPort,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly studentScores: IStudentScoreRepository,
    private readonly attendance: IAttendanceRepository,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<Legger> {
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    await this.access.ensure(caller, classroomId, semester.id, 'read')

    const enrollments = await this.enrollmentLookup.listByClassroom(
      classroomId,
      semester.id,
      HOMEROOM_ENROLLMENT_LIMIT,
    )

    const gradeSubjects = createEnrollmentGrader(
      this.academic,
      await resolveDefaultPassingScore(this.academic),
    )

    const rows: LeggerRow[] = []
    for (const enrollment of enrollments) {
      const scores = await this.studentScores.findAllForReportCard(
        enrollment.id,
      )
      const subjects = await gradeSubjects(scores)
      const totals = await this.attendance.getStatusCounts(enrollment.id)
      rows.push({
        enrollment,
        subjects,
        average: null,
        absence: {
          sickDays: totals.sick,
          excusedDays: totals.excused,
          absentDays: totals.absent,
        },
      })
    }

    classAverages(rows.map((row) => row.subjects)).forEach((average, index) => {
      rows[index].average = average
    })
    const ranks = denseRank(rows.map((row) => row.average))
    const subjectById = new Map<string, LeggerSubject>()
    const students: LeggerStudent[] = rows.map((row, index) => {
      const scores: Record<string, number> = {}
      for (const subject of row.subjects) {
        scores[subject.subjectId] = subject.scoreValue
        subjectById.set(subject.subjectId, {
          subjectId: subject.subjectId,
          name: subject.name,
          code: subject.code || null,
          group: null,
        })
      }
      return {
        enrollmentId: row.enrollment.id,
        studentName: row.enrollment.studentName,
        studentNis: row.enrollment.studentNis,
        scores,
        total:
          Math.round(
            row.subjects.reduce((sum, s) => sum + s.scoreValue, 0) * 100,
          ) / 100,
        average: row.average,
        rank: ranks[index] ?? null,
        absence: row.absence,
      }
    })

    students.sort((a, b) =>
      (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id'),
    )

    const [classroom] = await this.academic.listClassrooms([classroomId])
    const layoutRows = classroom?.gradeId
      ? await this.academic.listSubjectLayout(classroom.gradeId)
      : []
    const layoutSubjects = await this.academic.listSubjects(
      layoutRows.map((row) => row.subjectId),
    )
    const candidates = new Map<string, LeggerSubject>(
      layoutSubjects.map((subject) => [
        subject.id,
        { subjectId: subject.id, name: subject.name, code: null, group: null },
      ]),
    )
    for (const [id, subject] of subjectById) candidates.set(id, subject)

    return {
      classroomId,
      semesterId: semester.id,
      subjects: arrangeNilaiSubjects([...candidates.values()]).map((entry) => ({
        ...entry.subject,
        group: entry.parentLabel,
      })),
      students,
    }
  }
}
