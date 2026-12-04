import { Injectable } from '@nestjs/common'
import { ISchoolSnapshotPort } from '../../../platform/school-snapshot/school-snapshot.port.js'
import type { PublicSchoolProfileResult } from '../application/services/school-profile-view.mapper.js'
import { mergeEditorialWithDefaults } from '../domain/policies/school-profile-editorial.schema.js'
import { ISchoolProfileRepository } from '../domain/repositories/school-profile-repository.interface.js'

@Injectable()
export class GetPublicSchoolProfileUseCase {
  constructor(
    private readonly schoolProfileRepository: ISchoolProfileRepository,
    private readonly schoolSnapshotPort: ISchoolSnapshotPort,
  ) {}

  async execute(): Promise<PublicSchoolProfileResult> {
    const [entity, snapshot] = await Promise.all([
      this.schoolProfileRepository.findDefault(),
      this.schoolSnapshotPort.getSnapshot(),
    ])

    return {
      editorial: mergeEditorialWithDefaults(entity?.published ?? null),
      identity: snapshot.identity,
      academic: snapshot.academic,
      hr: snapshot.hr,
      student: snapshot.student,
      syncedAt: snapshot.syncedAt,
    }
  }
}
