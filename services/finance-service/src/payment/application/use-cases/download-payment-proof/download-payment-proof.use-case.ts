import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../../core/storage/storage.service.js'
import type { PaymentProofFileRecord } from '../../../domain/entities/payment.entity.js'
import { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'

export interface DownloadedPaymentProof {
  proofFile: PaymentProofFileRecord
  stream: Readable
  contentType?: string
  contentLength?: number
}

@Injectable()
export class DownloadPaymentProofUseCase {
  constructor(
    private readonly payments: IPaymentRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(id: string): Promise<DownloadedPaymentProof> {
    const existing = await this.payments.findById(id)
    if (!existing) {
      throw new NotFoundException('Payment not found')
    }
    if (!existing.proofFile) {
      throw new NotFoundException('Proof file not attached to this payment')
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
