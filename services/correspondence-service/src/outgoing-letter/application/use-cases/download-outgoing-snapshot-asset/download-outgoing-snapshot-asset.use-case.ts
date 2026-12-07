import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import { settingAssetKeyField } from '../../../../setting/domain/entities/correspondence-setting.entity.js'
import { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
import { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import type { SnapshotAssetSlot } from '../../../domain/entities/outgoing-letter.entity.js'
import { assertSnapshotAssetSlot } from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

export interface DownloadedOutgoingSnapshotAsset {
  stream: Readable
  contentType: string
  contentLength?: number
}

@Injectable()
export class DownloadOutgoingSnapshotAssetUseCase {
  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly settings: ICorrespondenceSettingRepository,
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(
    id: string,
    slotRaw: string,
  ): Promise<DownloadedOutgoingSnapshotAsset> {
    const slot = assertSnapshotAssetSlot(slotRaw)
    const letter = await this.letters.findById(id)
    if (!letter) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }

    const storageKey =
      letter.status === 'ISSUED' || letter.status === 'VOID'
        ? this.resolveFrozenSnapshotKey(letter, slot)
        : await this.resolveLiveAssetKey(letter.signerId, slot)

    if (!storageKey) {
      throw new NotFoundException('Aset surat tidak tersedia')
    }

    return this.storage.getObjectStream(storageKey)
  }

  private resolveFrozenSnapshotKey(
    letter: {
      letterheadSnapshot: {
        logoStorageKey: string | null
        stampStorageKey: string | null
        basmalahStorageKey: string | null
      } | null
      signerSnapshot: {
        signatureStorageKey: string | null
      } | null
    },
    slot: SnapshotAssetSlot,
  ): string | null {
    if (slot === 'signature') {
      return letter.signerSnapshot?.signatureStorageKey ?? null
    }
    return letter.letterheadSnapshot?.[settingAssetKeyField(slot)] ?? null
  }

  private async resolveLiveAssetKey(
    signerId: string | null,
    slot: SnapshotAssetSlot,
  ): Promise<string | null> {
    if (slot === 'signature') {
      if (!signerId) {
        return null
      }
      const signer = await this.signers.findById(signerId)
      return signer?.signatureStorageKey ?? null
    }
    const setting = await this.settings.findDefault()
    return setting?.[settingAssetKeyField(slot)] ?? null
  }
}
