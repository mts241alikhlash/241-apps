import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { FreezeRaporSnapshotsUseCase } from '../../../../rapor-format/application/use-cases/freeze-rapor-snapshots.use-case.js'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'
import { GenerateReportCardUseCase } from '../generate-report-card/generate-report-card.use-case.js'

@Injectable()
export class PublishReportCardUseCase {
  private readonly logger = new Logger(PublishReportCardUseCase.name)

  constructor(
    private readonly reportCardRepository: IReportCardRepository,
    private readonly generateReportCard: GenerateReportCardUseCase,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly freezeSnapshots: FreezeRaporSnapshotsUseCase,
  ) {}

  async execute(id: string) {
    let existing = await this.reportCardRepository.findById(id)
    if (!existing)
      throw new NotFoundException(`ReportCard with ID ${id} not found`)

    if (!existing.isPublished && existing.enrollmentId) {
      existing = await this.generateReportCard.execute({
        enrollmentId: existing.enrollmentId,
      })
    }

    if (
      !existing.isPublished &&
      (existing.totalAverage === null || existing.totalAverage === undefined)
    ) {
      throw new BadRequestException(
        'Cannot publish report card without calculated total average grades',
      )
    }

    const publishing = !existing.isPublished
    if (publishing && existing.enrollmentId) {
      const enrollment = await this.enrollmentLookup.findSummary(
        existing.enrollmentId,
      )
      if (enrollment) {
        await this.freezeSnapshots.execute(
          enrollment.classroomId,
          enrollment.semesterId,
          [existing.enrollmentId],
        )
      }
    }

    const updated = await this.reportCardRepository.update(id, {
      isPublished: publishing,
    })
    if (!publishing && existing.enrollmentId) {
      await this.freezeSnapshots.clear(existing.enrollmentId)
    }

    this.logger.log(
      `ReportCard ${id} ${updated.isPublished ? 'published' : 'unpublished'}`,
    )
    return updated
  }
}
