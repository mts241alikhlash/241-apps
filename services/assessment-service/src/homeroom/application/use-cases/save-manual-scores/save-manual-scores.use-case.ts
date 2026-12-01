import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { BulkUpsertStudentScoresUseCase } from '../../../../assessment/application/use-cases/bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'
import { IAssessmentItemRepository } from '../../../../assessment/domain/repositories/assessment-item.repository.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { HomeroomCaller } from '../../services/homeroom-access.service.js'
import { resolveHomeroomSemester } from '../../services/resolve-homeroom-semester.js'

export const MANUAL_SCORE_ITEM_NAME = 'Nilai Akhir Manual'
const MANAGE_EVERY_SCORE = 'student-scores.manage'

export interface SaveManualScoresInput {
  classroomId: string
  subjectId: string
  semesterId?: string
  records: { enrollmentId: string; score: number | null }[]
}

@Injectable()
export class SaveManualScoresUseCase {
  constructor(
    private readonly academic: IAcademicLookupPort,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly items: IAssessmentItemRepository,
    private readonly bulkUpsert: BulkUpsertStudentScoresUseCase,
  ) {}

  async execute(
    caller: HomeroomCaller,
    input: SaveManualScoresInput,
  ): Promise<void> {
    const semester = await resolveHomeroomSemester(
      this.academic,
      input.semesterId,
    )
    const teachingAssignmentId = await this.academic.findTeachingAssignmentId(
      input.classroomId,
      input.subjectId,
      semester.id,
    )
    if (teachingAssignmentId === null) {
      throw new NotFoundException(
        'Belum ada pengampu mapel ini di kelas tersebut',
      )
    }
    await this.assertMayWrite(caller, teachingAssignmentId, semester.id)

    const existing = (
      await this.items.findAllByTeachingAssignment(teachingAssignmentId)
    ).find((item) => item.isFinalOverride)
    const item =
      existing ??
      (await this.items.create({
        teachingAssignmentId,
        name: MANUAL_SCORE_ITEM_NAME,
        type: AssessmentType.FINAL,
        weight: 1,
        maxScore: 100,
        material: null,
        kktp: null,
        isFinalOverride: true,
      }))

    await this.bulkUpsert.execute(
      { assessmentItemId: item.id, records: input.records },
      caller.id,
    )
  }

  private async assertMayWrite(
    caller: HomeroomCaller,
    teachingAssignmentId: string,
    semesterId: string,
  ): Promise<void> {
    if (caller.permissions.includes(MANAGE_EVERY_SCORE)) return
    const employeeId = await this.employees.findEmployeeIdByUserId(caller.id)
    const taught = employeeId
      ? await this.academic.listTeachingAssignmentsByEmployee(
          employeeId,
          semesterId,
        )
      : []
    if (!taught.some((a) => a.id === teachingAssignmentId)) {
      throw new ForbiddenException(
        'Hanya guru pengampu mapel ini di kelas ini yang dapat mengisi nilai manual',
      )
    }
  }
}
