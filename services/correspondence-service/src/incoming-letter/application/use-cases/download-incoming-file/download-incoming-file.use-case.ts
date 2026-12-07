import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'

export interface DownloadedIncomingFile {
  stream: Readable
  contentType: string
  contentLength?: number
  originalName: string
}

@Injectable()
export class DownloadIncomingFileUseCase {
  constructor(
    private readonly incomingLetters: IIncomingLetterRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(id: string): Promise<DownloadedIncomingFile> {
    const existing = await this.incomingLetters.findById(id)
    if (!existing) {
      throw new NotFoundException('Surat masuk tidak ditemukan')
    }
    if (!existing.fileStorageKey) {
      throw new NotFoundException('Berkas surat masuk belum diunggah')
    }

    const stored = await this.storage.getObjectStream(existing.fileStorageKey)
    return {
      stream: stored.stream,
      contentType: existing.fileMimeType ?? stored.contentType,
      contentLength:
        stored.contentLength ?? existing.fileSizeBytes ?? undefined,
      originalName: existing.fileOriginalName ?? 'incoming-letter',
    }
  }
}
