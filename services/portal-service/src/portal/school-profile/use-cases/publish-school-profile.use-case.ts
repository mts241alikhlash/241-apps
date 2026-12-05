import { ConflictException, Injectable, Logger } from '@nestjs/common'
import { IFileRepository } from '../../../platform/file/domain/interfaces/file-repository.interface.js'
import { ISchoolSnapshotPort } from '../../../platform/school-snapshot/school-snapshot.port.js'
import { SyncMediaUsageUseCase } from '../../media/use-cases/sync-media-usage.use-case.js'
import { PortalCacheService } from '../../shared/services/portal-cache.service.js'
import { validateProfileImageFiles } from '../application/services/school-profile-image.validator.js'
import {
  toAdminSchoolProfileResult,
  type AdminSchoolProfileResult,
} from '../application/services/school-profile-view.mapper.js'
import { extractEditorialFileIds } from '../domain/policies/school-profile-editorial.schema.js'
import { ISchoolProfileRepository } from '../domain/repositories/school-profile-repository.interface.js'

@Injectable()
export class PublishSchoolProfileUseCase {
  private readonly logger = new Logger(PublishSchoolProfileUseCase.name)

  constructor(
    private readonly schoolProfileRepository: ISchoolProfileRepository,
    private readonly schoolSnapshotPort: ISchoolSnapshotPort,
    private readonly syncMediaUsageUseCase: SyncMediaUsageUseCase,
    private readonly portalCacheService: PortalCacheService,
    private readonly fileRepository: IFileRepository,
  ) {}

  async execute(userId: string): Promise<AdminSchoolProfileResult> {
    const existing = await this.schoolProfileRepository.findDefault()
    if (!existing?.draft) {
      throw new ConflictException(
        'No school profile draft available to publish or draft changed concurrently',
      )
    }

    await validateProfileImageFiles(
      this.fileRepository,
      extractEditorialFileIds(existing.draft),
    )

    const published = await this.schoolProfileRepository.publish(
      userId,
      existing.draftUpdatedAt,
    )
    if (!published) {
      throw new ConflictException(
        'No school profile draft available to publish or draft changed concurrently',
      )
    }

    try {
      await this.syncMediaUsageUseCase.execute({
        column: 'profileId',
        ownerId: published.id,
        profileFileIds: extractEditorialFileIds(published.published),
      })
    } catch (error) {
      await this.schoolProfileRepository
        .restoreState(existing, published.publishedAt)
        .catch((restoreError) => {
          this.logger.error(
            `Failed to restore school profile after media usage sync error: ${
              restoreError instanceof Error
                ? restoreError.message
                : String(restoreError)
            }`,
          )
        })
      throw error
    }

    await this.portalCacheService.invalidate()

    const snapshot = await this.schoolSnapshotPort.getSnapshot()
    return toAdminSchoolProfileResult(published, snapshot)
  }
}
