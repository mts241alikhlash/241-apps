import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'

export interface DownloadedSignerSignature {
  stream: Readable
  contentType: string
  contentLength?: number
}

@Injectable()
export class DownloadSignerSignatureUseCase {
  constructor(
    private readonly signers: ICorrespondenceSignerRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(id: string): Promise<DownloadedSignerSignature> {
    const existing = await this.signers.findById(id)
    if (!existing?.signatureStorageKey) {
      throw new NotFoundException('Gambar tanda tangan tidak ditemukan')
    }

    return this.storage.getObjectStream(existing.signatureStorageKey)
  }
}
