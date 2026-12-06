import { ForbiddenException, Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { SupervisedClassroom } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import {
  IStudentScoreRepository,
  type ReportCardScoreRow,
} from '../../../../assessment/domain/repositories/student-score.repository.js'
import {
  IScoreSubmissionRepository,
  type ScoreSubmission,
} from '../../../../assessment/domain/repositories/score-submission.repository.js'
import { toSubmittedRows } from '../../../../assessment/infrastructure/persistence/prisma/submission-rows.js'
import { IProfileLookupPort } from '../../../../platform/profile-lookup/profile-lookup.port.js'
import { resolveDefaultPassingScore } from '../../services/resolve-default-passing-score.js'
import {
  calculateSubjectGrades,
  scoresByType,
  calculateSubjectScore,
  missingTypes,
  type SubjectGradeInput,
} from '../../../../report-card/application/services/calculate-subject-grades.js'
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
  score: number
  maxScore: number
  weight: number
  adjusted: boolean
  originalScore: number | null
}

export interface FinalScoreStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  daily: number | null
  assignment: number | null
  practical: number | null
  midterm: number | null
  final: number | null
  score: number | null
  predicate: string | null
  isComplete: boolean | null
  manualScore: number | null
  calculatedScore: number | null
  typeWeights: Record<string, number>
  missingTypes: string[]
  items: FinalScoreItem[]
}

export interface FinalScoreSubject {
  subjectId: string
  name: string
  code: string | null
  passingScore: number
  canEditManual: boolean
  submission: { submittedAt: Date; submittedByName: string | null } | null
  hasUnsentChanges: boolean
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

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`,
      )
      .join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

const rowKey = (row: { enrollmentId: string; assessmentItemId: string }) =>
  `${row.enrollmentId}:${row.assessmentItemId}`

function hasUnsent(
  live: ReportCardScoreRow[],
  submission: ScoreSubmission | undefined,
  listed: Set<string>,
): boolean {
  if (!submission) return live.length > 0
  const sortRows = <
    T extends { enrollmentId: string; assessmentItemId: string },
  >(
    rows: T[],
  ) => [...rows].sort((a, b) => rowKey(a).localeCompare(rowKey(b)))
  const sortWeights = (weights: { type: string; weight: number }[]) =>
    [...weights].sort((a, b) => a.type.localeCompare(b.type))
  const liveWeights =
    live[0]?.assessmentItem.teachingAssignment.assessmentWeights ??
    submission.weights
  return (
    canonical(sortRows(toSubmittedRows(live))) !==
      canonical(
        sortRows(submission.rows.filter((row) => listed.has(row.enrollmentId))),
      ) ||
    canonical(sortWeights(liveWeights)) !==
      canonical(sortWeights(submission.weights))
  )
}

function calculatedOf(input: SubjectGradeInput): number | null {
  const score = calculateSubjectScore({ ...input, manualScore: undefined })
  return score === null ? null : Math.round(score * 100) / 100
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

    const subjects = new Map<string, FinalScoreSubject>()
    const rowsBySubject = new Map<string, Map<string, FinalScoreStudent>>()
    const curriculumPassing = new Map(
      (
        await this.academic.findPassingScores(
          [...(taught?.values() ?? [])]
            .filter((assignment) => assignment.passingScore === null)
            .map((assignment) => ({
              gradeId: assignment.classroomGradeId,
              academicYearId: assignment.classroomAcademicYearId,
              subjectId: assignment.subjectId,
            })),
        )
      ).map((row) => [row.subjectId, row.passingScore]),
    )
    for (const assignment of taught?.values() ?? []) {
      subjects.set(assignment.subjectId, {
        subjectId: assignment.subjectId,
        name: assignment.subjectName,
        code: assignment.subjectCode,
        passingScore:
          assignment.passingScore ??
          curriculumPassing.get(assignment.subjectId) ??
          defaultPassingScore,
        canEditManual: false,
        submission: null,
        hasUnsentChanges: false,
        students: [],
      })
    }

    const editable = await this.editableSubjects(caller, scope, classroomId)
    const isEditable = (subjectId: string) =>
      editable === null || editable.has(subjectId)
    const inScope = (row: ReportCardScoreRow) =>
      taught === null ||
      taught.has(row.assessmentItem.teachingAssignment.subject.id)
    const subjectOf = (row: ReportCardScoreRow) =>
      row.assessmentItem.teachingAssignment.subject.id
    const assignmentBySubject = new Map<string, string>(
      [...(taught?.values() ?? [])].map((a) => [a.subjectId, a.id]),
    )
    const liveByAssignment = new Map<string, ReportCardScoreRow[]>()

    for (const enrollment of enrollments) {
      const live = (
        await this.studentScores.findLiveForReportCard(enrollment.id)
      ).filter(inScope)
      const submitted =
        editable === null
          ? []
          : (await this.studentScores.findAllForReportCard(enrollment.id))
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
          passingScore: input.passingScore,
          canEditManual: false,
          submission: null,
          hasUnsentChanges: false,
          students: [],
        })
      }
      const inputs = groupScoresBySubject(scores, await resolverFor(scores))
      for (const input of inputs) {
        const known = subjects.get(input.subjectId)
        if (known) known.passingScore = input.passingScore
        if (!known) {
          subjects.set(input.subjectId, {
            subjectId: input.subjectId,
            name: input.subjectName,
            code: input.subjectCode,
            passingScore: input.passingScore,
            canEditManual: false,
            submission: null,
            hasUnsentChanges: false,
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
          studentNisn: enrollment.studentNisn,
          daily: types.DAILY ?? null,
          assignment: types.ASSIGNMENT ?? null,
          practical: types.PRACTICAL ?? null,
          midterm: types.MIDTERM ?? null,
          final: types.FINAL ?? null,
          score: grade?.scoreValue ?? null,
          predicate: grade?.predicate ?? null,
          isComplete: grade?.isComplete ?? null,
          manualScore: input.manualScore ?? null,
          calculatedScore: calculatedOf(input),
          typeWeights: { ...input.typeWeights },
          missingTypes: missingTypes(input).map(String),
          items: scores
            .filter(
              (row) =>
                row.score !== null &&
                !row.assessmentItem.isFinalOverride &&
                row.assessmentItem.teachingAssignment.subject.id ===
                  input.subjectId,
            )
            .map((row) => ({
              name: row.assessmentItem.name,
              type: String(row.assessmentItem.type),
              score: row.score ?? 0,
              maxScore: row.assessmentItem.maxScore ?? 100,
              weight: row.assessmentItem.weight ?? 1,
              adjusted: row.adjusted ?? false,
              originalScore: row.originalScore ?? null,
            })),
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
    const senders = [...latest.values()]
      .map((submission) => submission.submittedById)
      .filter((id): id is string => id !== null)
    const senderNames = new Map(
      senders.length === 0
        ? []
        : (await this.profiles.findByUserIds([...new Set(senders)])).map(
            (profile) => [profile.userId, profile.name],
          ),
    )
    const sendStatus = (subjectId: string) => {
      const assignmentId = assignmentBySubject.get(subjectId)
      const submission = assignmentId ? latest.get(assignmentId) : undefined
      return {
        submission: submission
          ? {
              submittedAt: submission.submittedAt,
              submittedByName: submission.submittedById
                ? (senderNames.get(submission.submittedById) ?? null)
                : null,
            }
          : null,
        hasUnsentChanges:
          isEditable(subjectId) &&
          hasUnsent(
            (assignmentId && liveByAssignment.get(assignmentId)) || [],
            submission,
            listed,
          ),
      }
    }

    return {
      classroomId,
      semesterId: scope.semesterId,
      subjects: [...subjects.values()]
        .map((subject) => {
          const rows = rowsBySubject.get(subject.subjectId)
          return {
            ...subject,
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
                    daily: null,
                    assignment: null,
                    practical: null,
                    midterm: null,
                    final: null,
                    score: null,
                    predicate: null,
                    isComplete: null,
                    manualScore: null,
                    calculatedScore: null,
                    typeWeights: {},
                    missingTypes: [],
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
  ): Promise<Set<string> | null> {
    if (caller.permissions.includes('student-scores.manage')) return null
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
