import { ForbiddenException, Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { SupervisedClassroom } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
import { DEFAULT_PASSING_SCORE } from '../../../../report-card/constants/report-card.constants.js'
import {
  calculateSubjectGrades,
  scoresByType,
} from '../../../../report-card/application/services/calculate-subject-grades.js'
import { groupScoresBySubject } from '../../../../report-card/application/services/group-scores-by-subject.js'
import {
  HOMEROOM_ENROLLMENT_LIMIT,
  HOMEROOM_READ_ALL_PERMISSION,
} from '../../../constants/homeroom.constants.js'
import type { HomeroomCaller } from '../../services/homeroom-access.service.js'
import { resolveHomeroomSemester } from '../../services/resolve-homeroom-semester.js'

export const FINAL_SCORES_ALL_PERMISSIONS = [
  'student-scores.manage',
  HOMEROOM_READ_ALL_PERMISSION,
]

export const FINAL_SCORES_REFUSED_MESSAGE =
  'Only the homeroom teacher of this class or a teacher of its subjects can see its final scores'

export interface FinalScoreStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  daily: number | null
  assignment: number | null
  midterm: number | null
  final: number | null
  score: number | null
  predicate: string | null
  isComplete: boolean | null
}

export interface FinalScoreSubject {
  subjectId: string
  name: string
  code: string | null
  passingScore: number
  students: FinalScoreStudent[]
}

export interface ClassFinalScores {
  classroomId: string
  semesterId: string
  subjects: FinalScoreSubject[]
}

interface Scope {
  semesterId: string
  full: boolean
  employeeId: string | null
}

@Injectable()
export class FinalScoresUseCase {
  constructor(
    private readonly academic: IAcademicLookupPort,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly enrollments: IEnrollmentLookupPort,
    private readonly studentScores: IStudentScoreRepository,
  ) {}

  async classrooms(
    caller: HomeroomCaller,
    semesterId?: string,
  ): Promise<SupervisedClassroom[]> {
    const scope = await this.scopeOf(caller, semesterId)
    const all = await this.academic.listSemesterClassrooms(scope.semesterId)
    if (scope.full) return all
    if (scope.employeeId === null) return []
    const [supervised, taught] = await Promise.all([
      this.academic.listSupervisedClassrooms(
        scope.employeeId,
        scope.semesterId,
      ),
      this.academic.listTeachingAssignmentsByEmployee(
        scope.employeeId,
        scope.semesterId,
      ),
    ])
    const ids = new Set([
      ...supervised.map((c) => c.id),
      ...taught.map((a) => a.classroomId),
    ])
    return all.filter((c) => ids.has(c.id))
  }

  async forClassroom(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<ClassFinalScores> {
    const scope = await this.scopeOf(caller, semesterId)
    const taught = await this.taughtSubjects(scope, classroomId)

    const enrollments = await this.enrollments.listByClassroom(
      classroomId,
      scope.semesterId,
      HOMEROOM_ENROLLMENT_LIMIT,
    )

    const subjects = new Map<string, FinalScoreSubject>()
    const rowsBySubject = new Map<string, Map<string, FinalScoreStudent>>()
    for (const assignment of taught?.values() ?? []) {
      subjects.set(assignment.subjectId, {
        subjectId: assignment.subjectId,
        name: assignment.subjectName,
        code: assignment.subjectCode,
        passingScore: assignment.passingScore ?? DEFAULT_PASSING_SCORE,
        students: [],
      })
    }

    for (const enrollment of enrollments) {
      const scores = (
        await this.studentScores.findAllForReportCard(enrollment.id)
      ).filter(
        (row) =>
          taught === null ||
          taught.has(row.assessmentItem.teachingAssignment.subject.id),
      )
      const inputs = groupScoresBySubject(
        scores,
        (assignment) => assignment.passingScore ?? DEFAULT_PASSING_SCORE,
      )
      for (const input of inputs) {
        if (!subjects.has(input.subjectId)) {
          subjects.set(input.subjectId, {
            subjectId: input.subjectId,
            name: input.subjectName,
            code: input.subjectCode,
            passingScore: input.passingScore,
            students: [],
          })
        }
        const types = scoresByType(input)
        const [grade] = calculateSubjectGrades([input])
        const rows =
          rowsBySubject.get(input.subjectId) ??
          new Map<string, FinalScoreStudent>()
        rows.set(enrollment.id, {
          enrollmentId: enrollment.id,
          studentName: enrollment.studentName,
          studentNis: enrollment.studentNis,
          daily: types.DAILY ?? null,
          assignment: types.ASSIGNMENT ?? null,
          midterm: types.MIDTERM ?? null,
          final: types.FINAL ?? null,
          score: grade?.scoreValue ?? null,
          predicate: grade?.predicate ?? null,
          isComplete: grade?.isComplete ?? null,
        })
        rowsBySubject.set(input.subjectId, rows)
      }
    }

    const byName = (a: { studentName: string | null }, b: typeof a) =>
      (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id')

    return {
      classroomId,
      semesterId: scope.semesterId,
      subjects: [...subjects.values()]
        .map((subject) => {
          const rows = rowsBySubject.get(subject.subjectId)
          return {
            ...subject,
            students: enrollments
              .map(
                (enrollment) =>
                  rows?.get(enrollment.id) ?? {
                    enrollmentId: enrollment.id,
                    studentName: enrollment.studentName,
                    studentNis: enrollment.studentNis,
                    daily: null,
                    assignment: null,
                    midterm: null,
                    final: null,
                    score: null,
                    predicate: null,
                    isComplete: null,
                  },
              )
              .sort(byName),
          }
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    }
  }

  private async scopeOf(
    caller: HomeroomCaller,
    semesterId?: string,
  ): Promise<Scope> {
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    const full = FINAL_SCORES_ALL_PERMISSIONS.some((code) =>
      caller.permissions.includes(code),
    )
    const employeeId = full
      ? null
      : await this.employees.findEmployeeIdByUserId(caller.id)
    return { semesterId: semester.id, full, employeeId }
  }

  private async taughtSubjects(scope: Scope, classroomId: string) {
    if (scope.full) return null
    if (scope.employeeId === null) {
      throw new ForbiddenException(FINAL_SCORES_REFUSED_MESSAGE)
    }
    const supervises = await this.academic.supervisesClassroom(
      scope.employeeId,
      classroomId,
      scope.semesterId,
    )
    if (supervises) return null
    const assignments = (
      await this.academic.listTeachingAssignmentsByEmployee(
        scope.employeeId,
        scope.semesterId,
      )
    ).filter((assignment) => assignment.classroomId === classroomId)
    if (assignments.length === 0) {
      throw new ForbiddenException(FINAL_SCORES_REFUSED_MESSAGE)
    }
    return new Map(assignments.map((a) => [a.subjectId, a]))
  }
}
