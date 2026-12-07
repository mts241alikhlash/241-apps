import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  pruneReplacedAssetIfUnreferenced,
  safeDeleteStorageFile,
  type UploadedImagePayload,
} from '../../../../core/storage/safe-storage.helper.js'
import { StorageService } from '../../../../core/storage/storage.service.js'
import {
  IMAGE_FILE_KINDS,
  validateUploadedFile,
} from '../../../../shared/domain/file-validation.policy.js'
import {
  assertSettingAssetSlot,
  type CorrespondenceSettingRecord,
  settingAssetKeyField,
} from '../../../domain/entities/correspondence-setting.entity.js'
import { ICorrespondenceSettingRepository } from '../../../domain/repositories/correspondence-setting.repository.js'

export interface UploadSettingAssetInput {
  slot: string
  actorId: string
  file?: UploadedImagePayload
}

@Injectable()
export class UploadSettingAssetUseCase {
  private readonly logger = new Logger(UploadSettingAssetUseCase.name)

  constructor(
    private readonly settings: ICorrespondenceSettingRepository,
    private readonly storage: StorageService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UploadSettingAssetInput,
  ): Promise<CorrespondenceSettingRecord> {
    const slot = assertSettingAssetSlot(input.slot)
    const validated = validateUploadedFile(input.file, IMAGE_FILE_KINDS)
    const slotField = settingAssetKeyField(slot)

    const existing = await this.settings.findDefault()
    const oldKey = existing?.[slotField] ?? null
    const storageKey = `correspondence/assets/${slot}-${randomUUID()}.${validated.extension}`

    await this.storage.uploadFile(
      input.file!.buffer,
      storageKey,
      validated.mimeType,
    )

    let updated: CorrespondenceSettingRecord
    try {
      updated = await this.settings.upsertDefault({
        [slotField]: storageKey,
        updatedById: input.actorId,
      })
    } catch (error: unknown) {
      await safeDeleteStorageFile(this.logger, this.storage, storageKey)
      throw error
    }

    await pruneReplacedAssetIfUnreferenced({
      logger: this.logger,
      storage: this.storage,
      oldKey,
      newKey: storageKey,
      isReferenced: (key) =>
        this.settings.isStorageKeyReferencedBySnapshot(key),
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-settings.asset-upload',
      resource: 'correspondence_setting',
      resourceId: updated.id,
      metadata: {
        slot,
        storageKey,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
      },
    })

    return updated
  }
}
