import { Injectable } from '@nestjs/common'
import type { CorrespondenceSettingRecord } from '../../../domain/entities/correspondence-setting.entity.js'
import { ICorrespondenceSettingRepository } from '../../../domain/repositories/correspondence-setting.repository.js'

@Injectable()
export class GetSettingUseCase {
  constructor(private readonly settings: ICorrespondenceSettingRepository) {}

  async execute(): Promise<CorrespondenceSettingRecord> {
    const existing = await this.settings.findDefault()
    if (existing) {
      return existing
    }
    return this.settings.upsertDefault({})
  }
}
