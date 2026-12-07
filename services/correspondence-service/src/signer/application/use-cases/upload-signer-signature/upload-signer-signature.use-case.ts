import { randomUUID } from 'node:crypto'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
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
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'

export interface UploadSignerSignatureInput {
  id: string
  actorId: string
  file?: UploadedImagePayload
}

@Injectable()
export class UploadSignerSignatureUseCase {
  private readonly logger = new Logger(UploadSignerSignatureUseCase.name)

  constructor(
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly storage: StorageService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UploadSignerSignatureInput,
  ): Promise<CorrespondenceSignerRecord> {
    const validated = validateUploadedFile(input.file, IMAGE_FILE_KINDS)

    const existing = await this.signers.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Penandatangan tidak ditemukan')
    }

    const oldKey = existing.signatureStorageKey
    const storageKey = `correspondence/signatures/${existing.id}-${randomUUID()}.${validated.extension}`

    await this.storage.uploadFile(
      input.file!.buffer,
      storageKey,
      validated.mimeType,
    )

    let updated: CorrespondenceSignerRecord
    try {
      updated = await this.signers.setSignatureKey(existing.id, storageKey)
    } catch (error: unknown) {
      await safeDeleteStorageFile(this.logger, this.storage, storageKey)
      throw error
    }

    await pruneReplacedAssetIfUnreferenced({
      logger: this.logger,
      storage: this.storage,
      oldKey,
      newKey: storageKey,
      isReferenced: (key) => this.signers.isStorageKeyReferencedBySnapshot(key),
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-signers.signature-upload',
      resource: 'correspondence_signer',
      resourceId: updated.id,
      metadata: {
        storageKey,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
      },
    })

    return updated
  }
}
