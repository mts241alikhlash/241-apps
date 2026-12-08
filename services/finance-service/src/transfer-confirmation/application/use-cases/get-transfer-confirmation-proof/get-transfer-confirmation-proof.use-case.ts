import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import type { TransferConfirmationProofFileRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'

export interface DownloadedTransferConfirmationProof {
  proofFile: TransferConfirmationProofFileRecord
  stream: Readable
  contentType?: string
  contentLength?: number
}

export interface GetTransferConfirmationProofInput {
  id: string
  ownerUserId?: string
}

@Injectable()
export class GetTransferConfirmationProofUseCase {
  constructor(
    private readonly confirmations: ITransferConfirmationRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(
    input: GetTransferConfirmationProofInput,
  ): Promise<DownloadedTransferConfirmationProof> {
    const record = input.ownerUserId
      ? await this.confirmations.findByIdForPayer(input.id, input.ownerUserId)
      : await this.confirmations.findById(input.id)
    if (!record) {
      throw new NotFoundException('Konfirmasi transfer tidak ditemukan')
    }
    const stored = await this.storage.getObject(record.proofFile.storageKey)
    return {
      proofFile: record.proofFile,
      stream: stored.stream,
      contentType: stored.contentType,
      contentLength: stored.contentLength,
    }
  }
}
