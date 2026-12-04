import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import type { FinanceProofFileRecord } from '../../../domain/entities/cash-transaction.entity.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface DownloadedCashTransactionProof {
  proofFile: FinanceProofFileRecord
  stream: Readable
  contentType?: string
  contentLength?: number
}

@Injectable()
export class DownloadCashTransactionProofUseCase {
  constructor(
    private readonly transactions: ICashTransactionRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(id: string): Promise<DownloadedCashTransactionProof> {
    const existing = await this.transactions.findById(id)
    if (!existing) {
      throw new NotFoundException('Cash transaction not found')
    }
    if (!existing.proofFile) {
      throw new NotFoundException('Proof file not attached to this transaction')
    }
    const stored = await this.storage.getObject(existing.proofFile.storageKey)
    return {
      proofFile: existing.proofFile,
      stream: stored.stream,
      contentType: stored.contentType,
      contentLength: stored.contentLength,
    }
  }
}
