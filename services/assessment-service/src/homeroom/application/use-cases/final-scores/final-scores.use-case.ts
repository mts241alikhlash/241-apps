import { ForbiddenException, Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { SupervisedClassroom } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import {
  IStudentScoreRepository,
  type ReportCardScoreRow,
} from '../../../../assessment/domain/repositories/student-score.repository.js'
import { IScoreSubmissionRepository } from '../../../../assessment/domain/repositories/score-submission.repository.js'
import { hasUnsentScores } from '../../../../assessment/application/services/has-unsent-scores.js'
import { IProfileLookupPort } from '../../../../platform/profile-lookup/profile-lookup.port.js'
import { resolveDefaultPassingScore } from '../../services/resolve-default-passing-score.js'
import {
  calculateSubjectGrades,
  calculateSubjectScore,
  DEFAULT_FINAL_WEIGHTS,
  finalWeightsOf,
  rdmParts,
  toRdmItemValue,
  type FinalWeights,
  type SubjectGradeInput,
} from '../../../../report-card/application/services/calculate-subject-grades.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import { groupScoresBySubject } from '../../../../report-card/application/services/group-scores-by-subject.js'
import { createPassingScoreResolver } from '../../../../report-card/application/services/create-enrollment-grader.js'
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

export interface FinalScoreItem {
  name: string
  type: string
  score: number | null
  maxScore: number
  value: number
  adjusted: boolean
  originalScore: number | null
}

export interface FinalScoreStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  studentGender: string | null
  studentBirthPlace: string | null
  studentBirthDate: string | null
  sumatif: number | null
  sas: number | null
  score: number | null
  predicate: string | null
  isComplete: boolean | null
  competency: string | null
  manualScore: number | null
  calculatedScore: number | null
  weights: FinalWeights
  items: FinalScoreItem[]
}

export interface FinalScoreSubject {
  subjectId: string
  name: string
  code: string | null
  teacherName: string | null
  passingScore: number
  canEditManual: boolean
  teachingAssignmentId: string | null
  submission: { submittedAt: Date; submittedByName: string | null } | null
  hasUnsentChanges: boolean
  students: FinalScoreStudent[]
}

export interface ClassFinalScores {
  classroomId: string
  semesterId: string
  isLocked: boolean
  subjects: FinalScoreSubject[]
}

interface Scope {
  semesterId: string
  full: boolean
  employeeId: string | null
}

function calculatedOf(input: SubjectGradeInput): number | null {
  return calculateSubjectScore({ ...input, manualScore: undefined })
}

@Injectable()
export class FinalScoresUseCase {
  constructor(
    private readonly academic: IAcademicLookupPort,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly enrollments: IEnrollmentLookupPort,
    private readonly studentScores: IStudentScoreRepository,
    private readonly submissions: IScoreSubmissionRepository,
    private readonly profiles: IProfileLookupPort,
    private readonly classroomLock: ClassroomLockService,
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
    const defaultPassingScore = await resolveDefaultPassingScore(this.academic)
    const resolverFor = createPassingScoreResolver(
      this.academic,
      defaultPassingScore,
    )

    const enrollments = await this.enrollments.listByClassroom(
      classroomId,
      scope.semesterId,
      HOMEROOM_ENROLLMENT_LIMIT,
    )
    const isLocked = await this.classroomLock.areEnrollmentsLocked(
      enrollments.map((enrollment) => enrollment.id),
    )

    const seededAssignments =
      taught ??
      new Map(
        (
          await this.academic.listTeachingAssignmentsByClassroom(
            classroomId,
            scope.semesterId,
          )
        ).map((assignment) => [assignment.subjectId, assignment]),
      )

    const subjects = new Map<string, FinalScoreSubject>()
    const rowsBySubject = new Map<string, Map<string, FinalScoreStudent>>()
    const curriculumPassing = new Map(
      (
        await this.academic.findPassingScores(
          [...seededAssignments.values()]
            .filter((assignment) => assignment.passingScore === null)
            .map((assignment) => ({
              gradeId: assignment.classroomGradeId,
              academicYearId: assignment.classroomAcademicYearId,
              subjectId: assignment.subjectId,
            })),
        )
      ).map((row) => [row.subjectId, row.passingScore]),
    )
    const teacherUserIdBySubject = new Map<string, string>()
    for (const assignment of seededAssignments.values()) {
      if (assignment.employeeUserId) {
        teacherUserIdBySubject.set(
          assignment.subjectId,
          assignment.employeeUserId,
        )
      }
      subjects.set(assignment.subjectId, {
        subjectId: assignment.subjectId,
        name: assignment.subjectName,
        code: assignment.subjectCode,
        teacherName: null,
        passingScore:
          assignment.passingScore ??
          curriculumPassing.get(assignment.subjectId) ??
          defaultPassingScore,
        canEditManual: false,
        teachingAssignmentId: assignment.id,
        submission: null,
        hasUnsentChanges: false,
        students: [],
      })
    }

    const editable = await this.editableSubjects(caller, scope, classroomId)
    const isEditable = (subjectId: string) => editable.has(subjectId)
    const inScope = (row: ReportCardScoreRow) =>
      taught === null ||
      taught.has(row.assessmentItem.teachingAssignment.subject.id)
    const subjectOf = (row: ReportCardScoreRow) =>
      row.assessmentItem.teachingAssignment.subject.id
    const assignmentBySubject = new Map<string, string>(
      [...seededAssignments.values()].map((a) => [a.subjectId, a.id]),
    )
    const liveByAssignment = new Map<string, ReportCardScoreRow[]>()

    for (const enrollment of enrollments) {
      const live = (
        await this.studentScores.findLiveForReportCard(enrollment.id)
      ).filter(inScope)
      const submitted = (
        await this.studentScores.findAllForReportCard(enrollment.id)
      )
        .filter(inScope)
        .filter((row) => !isEditable(subjectOf(row)))
      for (const row of live) {
        const assignmentId = row.assessmentItem.teachingAssignment.id
        assignmentBySubject.set(subjectOf(row), assignmentId)
        const list = liveByAssignment.get(assignmentId) ?? []
        list.push(row)
        liveByAssignment.set(assignmentId, list)
      }
      const scores = [
        ...live.filter((row) => isEditable(subjectOf(row))),
        ...submitted,
      ]
      for (const input of groupScoresBySubject(live, await resolverFor(live))) {
        if (subjects.has(input.subjectId)) continue
        subjects.set(input.subjectId, {
          subjectId: input.subjectId,
          name: input.subjectName,
          code: input.subjectCode,
          teacherName: null,
          passingScore: input.passingScore,
          canEditManual: false,
          teachingAssignmentId: null,
          submission: null,
          hasUnsentChanges: false,
          students: [],
        })
      }
      const inputs = groupScoresBySubject(scores, await resolverFor(scores))
      const scoreByItem = new Map(
        scores.map((row) => [row.assessmentItemId, row]),
      )
      for (const input of inputs) {
        const known = subjects.get(input.subjectId)
        if (known) known.passingScore = input.passingScore
        if (!known) {
          subjects.set(input.subjectId, {
            subjectId: input.subjectId,
            name: input.subjectName,
            code: input.subjectCode,
            teacherName: null,
            passingScore: input.passingScore,
            canEditManual: false,
            teachingAssignmentId: null,
            submission: null,
            hasUnsentChanges: false,
            students: [],
          })
        }
        const parts = rdmParts(input)
        const scoredById = new Map(
          input.assessments.map((row) => [row.itemId, row]),
        )
        const [grade] = calculateSubjectGrades([input])
        const rows =
          rowsBySubject.get(input.subjectId) ??
          new Map<string, FinalScoreStudent>()
        rows.set(enrollment.id, {
          enrollmentId: enrollment.id,
          studentName: enrollment.studentName,
          studentNis: enrollment.studentNis,
          studentNisn: enrollment.studentNisn,
          studentGender: enrollment.studentGender ?? null,
          studentBirthPlace: enrollment.studentBirthPlace ?? null,
          studentBirthDate: enrollment.studentBirthDate ?? null,
          sumatif: parts.sumatif,
          sas: parts.sas,
          score: grade?.scoreValue ?? null,
          predicate: grade?.predicate ?? null,
          isComplete: grade?.isComplete ?? null,
          competency: grade?.competency ?? null,
          manualScore: input.manualScore ?? null,
          calculatedScore: calculatedOf(input),
          weights: finalWeightsOf(input.typeWeights),
          items: (input.assessedItems ?? []).map((item) => {
            const row = scoredById.get(item.id)
            const live = scoreByItem.get(item.id)
            return {
              name: item.name,
              type: String(item.type),
              score: row?.score ?? null,
              maxScore: item.maxScore,
              value: toRdmItemValue(row?.score ?? null, item.maxScore),
              adjusted: live?.adjusted ?? false,
              originalScore: live?.originalScore ?? null,
            }
          }),
        })
        rowsBySubject.set(input.subjectId, rows)
      }
    }

    const byName = (a: { studentName: string | null }, b: typeof a) =>
      (a.studentName ?? '').localeCompare(b.studentName ?? '', 'id')

    const listed = new Set(enrollments.map((enrollment) => enrollment.id))
    const latest = await this.submissions.latestFor([
      ...new Set(assignmentBySubject.values()),
    ])
    const profileIds = [
      ...new Set([
        ...[...latest.values()]
          .map((submission) => submission.submittedById)
          .filter((id): id is string => id !== null),
        ...teacherUserIdBySubject.values(),
      ]),
    ]
    const profileNames = new Map(
      profileIds.length === 0
        ? []
        : (await this.profiles.findByUserIds(profileIds)).map((profile) => [
            profile.userId,
            profile.name,
          ]),
    )
    const sendStatus = (subjectId: string) => {
      const assignmentId = assignmentBySubject.get(subjectId)
      const submission = assignmentId ? latest.get(assignmentId) : undefined
      return {
        teachingAssignmentId: assignmentId ?? null,
        submission: submission
          ? {
              submittedAt: submission.submittedAt,
              submittedByName: submission.submittedById
                ? (profileNames.get(submission.submittedById) ?? null)
                : null,
            }
          : null,
        hasUnsentChanges:
          isEditable(subjectId) &&
          hasUnsentScores(
            (assignmentId && liveByAssignment.get(assignmentId)) || [],
            submission,
            listed,
          ),
      }
    }

    return {
      classroomId,
      semesterId: scope.semesterId,
      isLocked,
      subjects: [...subjects.values()]
        .map((subject) => {
          const rows = rowsBySubject.get(subject.subjectId)
          const teacherUserId = teacherUserIdBySubject.get(subject.subjectId)
          return {
            ...subject,
            teacherName: teacherUserId
              ? (profileNames.get(teacherUserId) ?? null)
              : null,
            ...sendStatus(subject.subjectId),
            canEditManual: isEditable(subject.subjectId),
            students: enrollments
              .map(
                (enrollment) =>
                  rows?.get(enrollment.id) ?? {
                    enrollmentId: enrollment.id,
                    studentName: enrollment.studentName,
                    studentNis: enrollment.studentNis,
                    studentNisn: enrollment.studentNisn,
                    studentGender: enrollment.studentGender ?? null,
                    studentBirthPlace: enrollment.studentBirthPlace ?? null,
                    studentBirthDate: enrollment.studentBirthDate ?? null,
                    sumatif: null,
                    sas: null,
                    score: null,
                    predicate: null,
                    isComplete: null,
                    competency: null,
                    manualScore: null,
                    calculatedScore: null,
                    weights: { ...DEFAULT_FINAL_WEIGHTS },
                    items: [],
                  },
              )
              .sort(byName),
          }
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    }
  }

  private async editableSubjects(
    caller: HomeroomCaller,
    scope: Scope,
    classroomId: string,
  ): Promise<Set<string>> {
    if (!caller.permissions.includes('student-scores.update')) return new Set()
    const employeeId = await this.employees.findEmployeeIdByUserId(caller.id)
    if (employeeId === null) return new Set()
    const taught = await this.academic.listTeachingAssignmentsByEmployee(
      employeeId,
      scope.semesterId,
    )
    return new Set(
      taught
        .filter((a) => a.classroomId === classroomId)
        .map((a) => a.subjectId),
    )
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
