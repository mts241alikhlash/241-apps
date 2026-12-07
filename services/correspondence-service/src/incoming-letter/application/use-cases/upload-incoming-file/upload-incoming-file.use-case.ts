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
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import {
  IIncomingLetterRepository,
  type SetIncomingFileResult,
} from '../../../domain/repositories/incoming-letter.repository.js'

export interface UploadIncomingFileInput {
  id: string
  actorId: string
  file?: UploadedImagePayload
}

@Injectable()
export class UploadIncomingFileUseCase {
  private readonly logger = new Logger(UploadIncomingFileUseCase.name)

  constructor(
    private readonly incomingLetters: IIncomingLetterRepository,
    private readonly storage: StorageService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: UploadIncomingFileInput): Promise<IncomingLetterRecord> {
    const validated = validateUploadedFile(input.file, ARCHIVE_FILE_KINDS)

    const existing = await this.incomingLetters.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Surat masuk tidak ditemukan')
    }

    const storageKey = `correspondence/incoming/${randomUUID()}.${validated.extension}`

    await this.storage.uploadFile(
      input.file!.buffer,
      storageKey,
      validated.mimeType,
    )

    let result: SetIncomingFileResult
    try {
      result = await this.incomingLetters.setFile(existing.id, {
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

    if (result.previousStorageKey && result.previousStorageKey !== storageKey) {
      await safeDeleteStorageFile(
        this.logger,
        this.storage,
        result.previousStorageKey,
      )
    }

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-incoming.file-upload',
      resource: 'incoming_letter',
      resourceId: result.letter.id,
      metadata: {
        storageKey,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
        originalName: validated.originalName,
      },
    })

    return result.letter
  }
}
