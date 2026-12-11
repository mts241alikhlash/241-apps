import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IAssessmentItemRepository } from '../../../domain/repositories/assessment-item.repository.js'
import { IGradingScopeReadPort } from '../../../domain/repositories/grading-scope-read.port.js'
import { IStudentScoreRepository } from '../../../domain/repositories/student-score.repository.js'
import { IExamScoreRepository } from '../../../../exam-score/domain/repositories/exam-score.repository.js'
import {
  raporItemNameOf,
  raporItemTypeOf,
} from '../sync-exam-score/sync-exam-score.use-case.js'

const MANAGE_ALL = 'student-scores.manage'
const READ_ALL = 'exam-scores.read-all'
const ITEM_MAX_SCORE = 100

export interface ExamAdjustmentActor {
  id: string
  permissions: string[]
}

export interface ExamAdjustmentScope {
  classroomId: string
  subjectId: string
  semesterId: string
  examTitle: string
  eventName: string | null
  examType: string | null
}

export interface ExamAdjustmentRow {
  enrollmentId: string
  studentId: string
  originalScore: number | null
  adjustedScore: number | null
}

export interface ExamAdjustments {
  canEdit: boolean
  rows: ExamAdjustmentRow[]
}

export interface ExamAdjustmentInput {
  studentId: string
  adjustedScore: number | null
}

@Injectable()
export class ExamScoreAdjustmentUseCase {
  constructor(
    private readonly academic: IAcademicLookupPort,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
    private readonly enrollments: IEnrollmentLookupPort,
    private readonly items: IAssessmentItemRepository,
    private readonly scores: IStudentScoreRepository,
    private readonly examScores: IExamScoreRepository,
  ) {}

  async list(
    actor: ExamAdjustmentActor,
    scope: ExamAdjustmentScope,
  ): Promise<ExamAdjustments> {
    const teachingAssignmentId = await this.teachingAssignmentOf(scope)
    const canEdit = await this.mayEdit(actor, teachingAssignmentId)
    if (!canEdit && !actor.permissions.includes(READ_ALL)) {
      throw new ForbiddenException(
        'Hanya guru pengampu mapel ini di kelas ini yang dapat melihat nilai ubah',
      )
    }
    const roster = await this.enrollments.listByClassroom(
      scope.classroomId,
      scope.semesterId,
    )
    const item = await this.findItem(
      teachingAssignmentId,
      await this.storedPeriodOf(scope),
    )
    const saved = item
      ? await this.scores.listAdjustments(
          item.id,
          roster.map((row) => row.id),
        )
      : []
    const byEnrollment = new Map(saved.map((row) => [row.enrollmentId, row]))
    return {
      canEdit,
      rows: roster.map((enrollment) => ({
        enrollmentId: enrollment.id,
        studentId: enrollment.studentId,
        originalScore: byEnrollment.get(enrollment.id)?.originalScore ?? null,
        adjustedScore: byEnrollment.get(enrollment.id)?.adjustedScore ?? null,
      })),
    }
  }

  async save(
    actor: ExamAdjustmentActor,
    scope: ExamAdjustmentScope,
    records: ExamAdjustmentInput[],
  ): Promise<void> {
    const teachingAssignmentId = await this.teachingAssignmentOf(scope)
    if (!(await this.mayEdit(actor, teachingAssignmentId))) {
      throw new ForbiddenException(
        'Hanya guru pengampu mapel ini di kelas ini yang dapat mengubah nilai',
      )
    }
    const enrollmentByStudent = new Map(
      (
        await this.enrollments.listByClassroom(
          scope.classroomId,
          scope.semesterId,
        )
      ).map((row) => [row.studentId, row.id]),
    )
    const rows = records.map((record) => {
      const enrollmentId = enrollmentByStudent.get(record.studentId)
      if (!enrollmentId) {
        throw new BadRequestException('Siswa bukan bagian dari kelas ini')
      }
      return { enrollmentId, adjustedScore: record.adjustedScore }
    })
    if (rows.length === 0) return

    const period = await this.storedPeriodOf(scope)
    const item =
      (await this.findItem(teachingAssignmentId, period)) ??
      (await this.items.create({
        teachingAssignmentId,
        name: raporItemNameOf(period),
        type: raporItemTypeOf(period),
        weight: 1,
        maxScore: ITEM_MAX_SCORE,
        material: null,
        kktp: null,
      }))
    await this.scores.saveAdjustments(item.id, rows, actor.id)
  }

  private async teachingAssignmentOf(
    scope: ExamAdjustmentScope,
  ): Promise<string> {
    const id = await this.academic.findTeachingAssignmentId(
      scope.classroomId,
      scope.subjectId,
      scope.semesterId,
    )
    if (id === null) {
      throw new NotFoundException(
        'Belum ada pengampu mapel ini di kelas tersebut',
      )
    }
    return id
  }

  private async mayEdit(
    actor: ExamAdjustmentActor,
    teachingAssignmentId: string,
  ): Promise<boolean> {
    if (actor.permissions.includes(MANAGE_ALL)) return true
    const employeeId = await this.employees.findEmployeeIdByUserId(actor.id)
    return (
      employeeId !== null &&
      this.gradingScope.teachesTeachingAssignment(
        employeeId,
        teachingAssignmentId,
      )
    )
  }

  private async storedPeriodOf(
    scope: ExamAdjustmentScope,
  ): Promise<ExamAdjustmentScope> {
    const [stored] = await this.examScores.findForClassSubject({
      classroomId: scope.classroomId,
      subjectId: scope.subjectId,
      semesterId: scope.semesterId,
      examTitle: scope.examTitle,
    })
    return stored
      ? {
          ...scope,
          eventName: stored.eventName,
          examType: stored.examType ?? scope.examType,
        }
      : scope
  }

  private async findItem(
    teachingAssignmentId: string,
    scope: ExamAdjustmentScope,
  ) {
    const name = raporItemNameOf(scope).toLowerCase()
    const type = String(raporItemTypeOf(scope))
    return (
      (await this.items.findAllByTeachingAssignment(teachingAssignmentId)).find(
        (item) =>
          item.name.trim().toLowerCase() === name && String(item.type) === type,
      ) ?? null
    )
  }
}
