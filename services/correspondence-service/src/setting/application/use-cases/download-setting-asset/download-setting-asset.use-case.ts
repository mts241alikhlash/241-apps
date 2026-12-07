import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import {
  assertSettingAssetSlot,
  settingAssetKeyField,
} from '../../../domain/entities/correspondence-setting.entity.js'
import { ICorrespondenceSettingRepository } from '../../../domain/repositories/correspondence-setting.repository.js'

export interface DownloadedSettingAsset {
  stream: Readable
  contentType: string
  contentLength?: number
}

@Injectable()
export class DownloadSettingAssetUseCase {
  constructor(
    private readonly settings: ICorrespondenceSettingRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(slotRaw: string): Promise<DownloadedSettingAsset> {
    const slot = assertSettingAssetSlot(slotRaw)
    const setting = await this.settings.findDefault()
    const storageKey = setting?.[settingAssetKeyField(slot)] ?? null

    if (!storageKey) {
      throw new NotFoundException('Aset kop surat belum diunggah')
    }

    return this.storage.getObjectStream(storageKey)
  }
}
