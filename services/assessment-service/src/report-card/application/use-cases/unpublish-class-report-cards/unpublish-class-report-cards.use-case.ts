import { Injectable, Logger } from '@nestjs/common'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { FreezeRaporSnapshotsUseCase } from '../../../../rapor-format/application/use-cases/freeze-rapor-snapshots.use-case.js'
import { BULK_GENERATE_ENROLLMENT_LIMIT } from '../../../constants/report-card.constants.js'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'

export interface UnpublishClassReportCardsInput {
  classroomId: string
  semesterId: string
}

export interface UnpublishClassReportCardsResult {
  total: number
  unpublished: number
}

@Injectable()
export class UnpublishClassReportCardsUseCase {
  private readonly logger = new Logger(UnpublishClassReportCardsUseCase.name)

  constructor(
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly reportCardRepository: IReportCardRepository,
    private readonly freezeSnapshots: FreezeRaporSnapshotsUseCase,
  ) {}

  async execute(
    input: UnpublishClassReportCardsInput,
  ): Promise<UnpublishClassReportCardsResult> {
    const enrollments = await this.enrollmentLookup.listByClassroom(
      input.classroomId,
      input.semesterId,
      BULK_GENERATE_ENROLLMENT_LIMIT,
    )

    let unpublished = 0
    for (const enrollment of enrollments) {
      const card = await this.reportCardRepository.findByEnrollmentId(
        enrollment.id,
      )
      if (!card?.isPublished) continue
      await this.reportCardRepository.update(card.id, { isPublished: false })
      await this.freezeSnapshots.clear(enrollment.id)
      unpublished += 1
    }

    this.logger.log(
      `Unpublished ${unpublished} report cards for classroom ${input.classroomId}`,
    )
    return { total: enrollments.length, unpublished }
  }
}
