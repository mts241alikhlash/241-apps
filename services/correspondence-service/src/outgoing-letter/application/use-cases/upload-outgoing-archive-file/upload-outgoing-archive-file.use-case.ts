import { randomUUID } from 'node:crypto'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import {
  safeDeleteStorageFile,
  type UploadedImagePayload,
} from '../../../../core/storage/safe-storage.helper.js'
import { StorageService } from '../../../../core/storage/storage.service.js'
import {
  ARCHIVE_FILE_KINDS,
  validateUploadedFile,
} from '../../../../shared/domain/file-validation.policy.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import { assertOutgoingLetterArchiveUploadable } from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

export interface UploadOutgoingArchiveFileInput {
  id: string
  actorId: string
  file?: UploadedImagePayload
}

@Injectable()
export class UploadOutgoingArchiveFileUseCase {
  private readonly logger = new Logger(UploadOutgoingArchiveFileUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly storage: StorageService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UploadOutgoingArchiveFileInput,
  ): Promise<OutgoingLetterRecord> {
    const validated = validateUploadedFile(input.file, ARCHIVE_FILE_KINDS)

    const existing = await this.letters.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }

    assertOutgoingLetterArchiveUploadable(existing.status)

    const oldKey = existing.archiveFileStorageKey
    const storageKey = `correspondence/outgoing/${existing.id}-${randomUUID()}.${validated.extension}`

    await this.storage.uploadFile(
      input.file!.buffer,
      storageKey,
      validated.mimeType,
    )

    let updated: OutgoingLetterRecord
    try {
      updated = await this.letters.setArchiveFile(existing.id, {
        storageKey,
        originalName: validated.originalName,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
        updatedById: input.actorId,
      })
    } catch (error: unknown) {
      await safeDeleteStorageFile(this.logger, this.storage, storageKey)
      throw error
    }

    if (oldKey && oldKey !== storageKey) {
      await safeDeleteStorageFile(this.logger, this.storage, oldKey)
    }

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-letters.archive-upload',
      resource: 'outgoing_letter',
      resourceId: updated.id,
      metadata: {
        storageKey,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
        originalName: validated.originalName,
      },
    })

    return updated
  }
}
