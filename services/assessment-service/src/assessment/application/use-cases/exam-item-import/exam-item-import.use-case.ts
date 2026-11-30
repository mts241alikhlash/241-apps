import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IExamScoreRepository } from '../../../../exam-score/domain/repositories/exam-score.repository.js'
import { ASSESSMENT_ITEM_NAME_CONFLICT_MESSAGE } from '../../../constants/assessment.constants.js'
import { IAssessmentItemRepository } from '../../../domain/repositories/assessment-item.repository.js'
import { IGradingScopeReadPort } from '../../../domain/repositories/grading-scope-read.port.js'
import type { TeachingActor } from '../../teaching-actor.js'
import { BulkUpsertStudentScoresUseCase } from '../bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'

const EXAM_ITEM_NAME_MAX_LENGTH = 100
const EXAM_ITEM_MAX_SCORE = 100

export interface ExamImportRow {
  enrollmentId: string
  studentName: string | null
  score: number
}

export interface ExamImportPreview {
  examTitle: string
  itemName: string
  itemExists: boolean
  matched: ExamImportRow[]
  unmatched: ExamImportRow[]
}

export interface ExamImportResult {
  assessmentItemId: string
  examTitle: string
  applied: number
  unmatched: number
}

const itemTypeOf = (rows: { examType: string | null }[]): AssessmentType =>
  rows.some((row) => row.examType === 'MIDTERM')
    ? AssessmentType.MIDTERM
    : AssessmentType.FINAL

@Injectable()
export class ExamItemImportUseCase {
  constructor(
    private readonly examScores: IExamScoreRepository,
    private readonly assessmentItemRepository: IAssessmentItemRepository,
    private readonly academicLookup: IAcademicLookupPort,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly employeeIdentity: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
    private readonly bulkUpsert: BulkUpsertStudentScoresUseCase,
  ) {}

  async listTitles(
    teachingAssignmentId: string,
    actor: TeachingActor,
  ): Promise<string[]> {
    const scope = await this.ensureScope(teachingAssignmentId, actor)
    return this.examScores.listTitlesForClassSubject(scope)
  }

  async preview(
    teachingAssignmentId: string,
    examTitle: string,
    actor: TeachingActor,
  ): Promise<ExamImportPreview> {
    const { scope, itemName, rows, roster } = await this.load(
      teachingAssignmentId,
      examTitle,
      actor,
    )
    const itemExists = await this.findExamItem(
      teachingAssignmentId,
      itemName,
      itemTypeOf(rows),
    ).then((item) => item !== null)
    const { matched, unmatched } = this.split(rows, roster)
    return {
      examTitle: scope.examTitle ?? examTitle,
      itemName,
      itemExists,
      matched,
      unmatched,
    }
  }

  async apply(
    teachingAssignmentId: string,
    examTitle: string,
    actor: TeachingActor,
  ): Promise<ExamImportResult> {
    const { scope, itemName, rows, roster } = await this.load(
      teachingAssignmentId,
      examTitle,
      actor,
    )
    const { matched, unmatched } = this.split(rows, roster)
    if (matched.length === 0) {
      throw new BadRequestException(
        'No score of this exam matches a student in the class',
      )
    }

    const type = itemTypeOf(rows)
    const item =
      (await this.findExamItem(teachingAssignmentId, itemName, type)) ??
      (await this.assessmentItemRepository.create({
        teachingAssignmentId,
        name: itemName,
        type,
        weight: 1,
        maxScore: EXAM_ITEM_MAX_SCORE,
        material: null,
        kktp: null,
      }))

    await this.bulkUpsert.execute({
      assessmentItemId: item.id,
      records: matched.map((row) => ({
        enrollmentId: row.enrollmentId,
        score: row.score,
      })),
    })

    return {
      assessmentItemId: item.id,
      examTitle: scope.examTitle ?? examTitle,
      applied: matched.length,
      unmatched: unmatched.length,
    }
  }

  private async load(
    teachingAssignmentId: string,
    examTitle: string,
    actor: TeachingActor,
  ) {
    const title = examTitle.trim()
    const itemName = title.slice(0, EXAM_ITEM_NAME_MAX_LENGTH)
    if (title.length === 0) {
      throw new BadRequestException('Pick the exam title to import')
    }
    const scope = {
      ...(await this.ensureScope(teachingAssignmentId, actor)),
      examTitle: title,
    }
    const rows = await this.examScores.findForClassSubject(scope)
    const roster = new Set(
      (
        await this.enrollmentLookup.listByClassroom(
          scope.classroomId,
          scope.semesterId,
        )
      ).map((enrollment) => enrollment.id),
    )
    return { scope, itemName, rows, roster }
  }

  private split(
    rows: { enrollmentId: string; studentName: string | null; score: number }[],
    roster: Set<string>,
  ) {
    const toRow = (row: (typeof rows)[number]): ExamImportRow => ({
      enrollmentId: row.enrollmentId,
      studentName: row.studentName,
      score: row.score,
    })
    return {
      matched: rows.filter((row) => roster.has(row.enrollmentId)).map(toRow),
      unmatched: rows.filter((row) => !roster.has(row.enrollmentId)).map(toRow),
    }
  }

  private async findExamItem(
    teachingAssignmentId: string,
    name: string,
    type: AssessmentType,
  ) {
    const items =
      await this.assessmentItemRepository.findAllByTeachingAssignment(
        teachingAssignmentId,
      )
    const clash = items.find(
      (item) => item.name.trim().toLowerCase() === name.trim().toLowerCase(),
    )
    if (!clash) return null
    if (String(clash.type) !== String(type)) {
      throw new BadRequestException(ASSESSMENT_ITEM_NAME_CONFLICT_MESSAGE)
    }
    return clash
  }

  private async ensureScope(
    teachingAssignmentId: string,
    actor: TeachingActor,
  ) {
    const [assignment] = await this.academicLookup.listTeachingAssignments([
      teachingAssignmentId,
    ])
    if (!assignment) {
      throw new NotFoundException('Teaching assignment not found')
    }

    const employeeId = await this.employeeIdentity.findEmployeeIdByUserId(
      actor.userId,
    )
    const teaches =
      actor.manageAll ||
      (employeeId !== null &&
        (await this.gradingScope.teachesTeachingAssignment(
          employeeId,
          teachingAssignmentId,
        )))
    if (!teaches) {
      throw new ForbiddenException(
        'You can only import exam scores into the classes you teach',
      )
    }

    return {
      classroomId: assignment.classroomId,
      subjectId: assignment.subjectId,
      semesterId: assignment.semesterId,
    }
  }
}
