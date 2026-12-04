import { Injectable } from '@nestjs/common'
import { ISchoolSnapshotPort } from '../../../platform/school-snapshot/school-snapshot.port.js'
import {
  toAdminSchoolProfileResult,
  type AdminSchoolProfileResult,
} from '../application/services/school-profile-view.mapper.js'
import { ISchoolProfileRepository } from '../domain/repositories/school-profile-repository.interface.js'

@Injectable()
export class DiscardSchoolProfileDraftUseCase {
  constructor(
    private readonly schoolProfileRepository: ISchoolProfileRepository,
    private readonly schoolSnapshotPort: ISchoolSnapshotPort,
  ) {}

  async execute(): Promise<AdminSchoolProfileResult> {
    const [entity, snapshot] = await Promise.all([
      this.schoolProfileRepository.discardDraft(),
      this.schoolSnapshotPort.getSnapshot(),
    ])
    return toAdminSchoolProfileResult(entity, snapshot)
  }
}
