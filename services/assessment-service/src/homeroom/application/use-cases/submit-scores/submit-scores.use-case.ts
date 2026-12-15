import { BadRequestException, Injectable } from '@nestjs/common'
import { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
import { IScoreSubmissionRepository } from '../../../../assessment/domain/repositories/score-submission.repository.js'
import { toSubmittedRows } from '../../../../assessment/infrastructure/persistence/prisma/submission-rows.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import { HOMEROOM_ENROLLMENT_LIMIT } from '../../../constants/homeroom.constants.js'
import type { HomeroomCaller } from '../../services/homeroom-access.service.js'
import {
  assertMayWriteSubject,
  resolveSubjectAssignment,
} from '../../services/subject-assignment-access.js'

export interface SubmitScoresInput {
  classroomId: string
  subjectId: string
  semesterId?: string
}

@Injectable()
export class SubmitScoresUseCase {
  constructor(
    private readonly academic: IAcademicLookupPort,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly enrollments: IEnrollmentLookupPort,
    private readonly scores: IStudentScoreRepository,
    private readonly submissions: IScoreSubmissionRepository,
    private readonly classroomLock: ClassroomLockService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    input: SubmitScoresInput,
  ): Promise<{ submittedAt: Date }> {
    const scope = await resolveSubjectAssignment(this.academic, input)
    await assertMayWriteSubject(
      this.academic,
      this.employees,
      caller,
      scope,
      'Hanya guru pengampu mapel ini di kelas ini yang dapat mengirim nilai',
    )
    const enrollments = await this.enrollments.listByClassroom(
      input.classroomId,
      scope.semesterId,
      HOMEROOM_ENROLLMENT_LIMIT,
    )
    if (enrollments.length === 0) {
      throw new BadRequestException('Belum ada siswa aktif di kelas ini')
    }
    const active = new Set(enrollments.map((enrollment) => enrollment.id))
    await this.classroomLock.ensureEnrollmentsUnlocked([...active])
    const rows = (
      await Promise.all(
        enrollments.map((enrollment) =>
          this.scores.findLiveForReportCard(enrollment.id),
        ),
      )
    )
      .flat()
      .filter(
        (row) =>
          row.assessmentItem.teachingAssignment.id ===
          scope.teachingAssignmentId,
      )
    const weights =
      rows[0]?.assessmentItem.teachingAssignment.assessmentWeights ?? []
    const previous = (
      await this.submissions.latestFor([scope.teachingAssignmentId])
    ).get(scope.teachingAssignmentId)
    const kept = (previous?.rows ?? []).filter(
      (row) => !active.has(row.enrollmentId),
    )
    const saved = await this.submissions.create({
      teachingAssignmentId: scope.teachingAssignmentId,
      submittedById: caller.id,
      weights,
      rows: [...toSubmittedRows(rows), ...kept],
    })
    return { submittedAt: saved.submittedAt }
  }
}
