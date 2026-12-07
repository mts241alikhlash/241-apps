import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import { assertOwnDisposition } from '../../../domain/policies/disposition-status.policy.js'
import { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'

export interface DownloadedMyDispositionFile {
  stream: Readable
  contentType: string
  contentLength?: number
  originalName: string
}

@Injectable()
export class DownloadMyDispositionFileUseCase {
  constructor(
    private readonly dispositions: ILetterDispositionRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(
    id: string,
    callerUserId: string,
  ): Promise<DownloadedMyDispositionFile> {
    const existing = await this.dispositions.findById(id)
    assertOwnDisposition(existing, callerUserId)

    const letter = existing.incomingLetter
    if (!letter.fileStorageKey) {
      throw new NotFoundException('Berkas surat masuk belum diunggah')
    }

    const stored = await this.storage.getObjectStream(letter.fileStorageKey)
    return {
      stream: stored.stream,
      contentType: letter.fileMimeType ?? stored.contentType,
      contentLength: stored.contentLength ?? letter.fileSizeBytes ?? undefined,
      originalName: letter.fileOriginalName ?? 'incoming-letter',
    }
  }
}
