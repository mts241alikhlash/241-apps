import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

export interface DownloadedOutgoingArchiveFile {
  stream: Readable
  contentType: string
  contentLength?: number
  originalName: string
}

@Injectable()
export class DownloadOutgoingArchiveFileUseCase {
  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(id: string): Promise<DownloadedOutgoingArchiveFile> {
    const existing = await this.letters.findById(id)
    if (!existing) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }
    if (!existing.archiveFileStorageKey) {
      throw new NotFoundException('Berkas arsip surat belum diunggah')
    }

    const stored = await this.storage.getObjectStream(
      existing.archiveFileStorageKey,
    )
    return {
      stream: stored.stream,
      contentType: existing.archiveFileMimeType ?? stored.contentType,
      contentLength:
        stored.contentLength ?? existing.archiveFileSizeBytes ?? undefined,
      originalName: existing.archiveFileOriginalName ?? 'archive',
    }
  }
}
