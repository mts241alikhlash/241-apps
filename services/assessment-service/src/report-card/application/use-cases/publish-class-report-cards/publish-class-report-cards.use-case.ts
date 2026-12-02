import { Injectable, Logger } from '@nestjs/common'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { FreezeRaporSnapshotsUseCase } from '../../../../rapor-format/application/use-cases/freeze-rapor-snapshots.use-case.js'
import { BULK_GENERATE_ENROLLMENT_LIMIT } from '../../../constants/report-card.constants.js'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'
import { BulkGenerateReportCardsUseCase } from '../bulk-generate-report-cards/bulk-generate-report-cards.use-case.js'

export interface PublishClassReportCardsInput {
  classroomId: string
  semesterId: string
}

export interface PublishClassReportCardsResult {
  total: number
  published: number
  alreadyPublished: number
  withoutScores: number
}

@Injectable()
export class PublishClassReportCardsUseCase {
  private readonly logger = new Logger(PublishClassReportCardsUseCase.name)

  constructor(
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly reportCardRepository: IReportCardRepository,
    private readonly bulkGenerate: BulkGenerateReportCardsUseCase,
    private readonly freezeSnapshots: FreezeRaporSnapshotsUseCase,
  ) {}

  async execute(
    input: PublishClassReportCardsInput,
  ): Promise<PublishClassReportCardsResult> {
    await this.bulkGenerate.execute(input)

    const enrollments = await this.enrollmentLookup.listByClassroom(
      input.classroomId,
      input.semesterId,
      BULK_GENERATE_ENROLLMENT_LIMIT,
    )

    const result: PublishClassReportCardsResult = {
      total: enrollments.length,
      published: 0,
      alreadyPublished: 0,
      withoutScores: 0,
    }

    const toPublish: { id: string; enrollmentId: string }[] = []
    for (const enrollment of enrollments) {
      const card = await this.reportCardRepository.findByEnrollmentId(
        enrollment.id,
      )
      if (card?.isPublished) {
        result.alreadyPublished += 1
      } else if (card?.totalAverage == null) {
        result.withoutScores += 1
      } else {
        toPublish.push({ id: card.id, enrollmentId: enrollment.id })
      }
    }

    await this.freezeSnapshots.execute(
      input.classroomId,
      input.semesterId,
      toPublish.map((item) => item.enrollmentId),
    )
    for (const item of toPublish) {
      await this.reportCardRepository.update(item.id, { isPublished: true })
      result.published += 1
    }

    this.logger.log(
      `Published report cards for classroom ${input.classroomId} — published: ${result.published}, already: ${result.alreadyPublished}, without scores: ${result.withoutScores}`,
    )
    return result
  }
}
