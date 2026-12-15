import { Injectable } from '@nestjs/common'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { BulkUpsertStudentScoresUseCase } from '../../../../assessment/application/use-cases/bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'
import { IAssessmentItemRepository } from '../../../../assessment/domain/repositories/assessment-item.repository.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import type { HomeroomCaller } from '../../services/homeroom-access.service.js'
import {
  assertMayWriteSubject,
  resolveSubjectAssignment,
} from '../../services/subject-assignment-access.js'

export const MANUAL_SCORE_ITEM_NAME = 'Nilai Akhir Manual'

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
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    input: SaveManualScoresInput,
  ): Promise<void> {
    const scope = await resolveSubjectAssignment(this.academic, input)
    await assertMayWriteSubject(
      this.academic,
      this.employees,
      caller,
      scope,
      'Hanya guru pengampu mapel ini di kelas ini yang dapat mengisi nilai manual',
    )
    const { teachingAssignmentId } = scope
    await this.classroomLock.ensureClassroomUnlocked(
      input.classroomId,
      scope.semesterId,
    )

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
}
