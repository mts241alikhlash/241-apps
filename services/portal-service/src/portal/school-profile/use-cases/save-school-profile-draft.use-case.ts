import { BadRequestException, Injectable } from '@nestjs/common'
import { IFileRepository } from '../../../platform/file/domain/interfaces/file-repository.interface.js'
import { ISchoolSnapshotPort } from '../../../platform/school-snapshot/school-snapshot.port.js'
import { validateProfileImageFiles } from '../application/services/school-profile-image.validator.js'
import {
  toAdminSchoolProfileResult,
  type AdminSchoolProfileResult,
} from '../application/services/school-profile-view.mapper.js'
import {
  extractEditorialFileIds,
  schoolProfileEditorialSchema,
  type SchoolProfileEditorialInput,
} from '../domain/policies/school-profile-editorial.schema.js'
import { ISchoolProfileRepository } from '../domain/repositories/school-profile-repository.interface.js'

@Injectable()
export class SaveSchoolProfileDraftUseCase {
  constructor(
    private readonly schoolProfileRepository: ISchoolProfileRepository,
    private readonly schoolSnapshotPort: ISchoolSnapshotPort,
    private readonly fileRepository: IFileRepository,
  ) {}

  async execute(
    input: SchoolProfileEditorialInput,
    userId: string,
  ): Promise<AdminSchoolProfileResult> {
    const parsed = schoolProfileEditorialSchema.safeParse(input)
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => issue.message)
        .join('; ')
      throw new BadRequestException(detail || 'Invalid school profile draft')
    }

    await validateProfileImageFiles(
      this.fileRepository,
      extractEditorialFileIds(parsed.data),
    )

    const [entity, snapshot] = await Promise.all([
      this.schoolProfileRepository.saveDraft(parsed.data, userId),
      this.schoolSnapshotPort.getSnapshot(),
    ])
    return toAdminSchoolProfileResult(entity, snapshot)
  }
}
