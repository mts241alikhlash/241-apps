import { randomUUID } from 'node:crypto'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { validateProofFile } from '../../../../core/storage/proof-file.validator.js'
import {
  buildProofStorageKey,
  StorageService,
} from '../../../../core/storage/storage.service.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import { assertProofAttachablePaymentStatus } from '../../../domain/policies/payment.policy.js'
import { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'

export interface UploadPaymentProofInput {
  id: string
  actorId: string
  file?: {
    buffer: Buffer
    size: number
    originalName: string
  }
}

@Injectable()
export class UploadPaymentProofUseCase {
  private readonly logger = new Logger(UploadPaymentProofUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly payments: IPaymentRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(input: UploadPaymentProofInput): Promise<StudentPaymentRecord> {
    const validated = validateProofFile(input.file)

    const existing = await this.payments.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Payment not found')
    }
    assertProofAttachablePaymentStatus(existing.status)

    const proofId = randomUUID()
    const storageKey = buildProofStorageKey(proofId)
    await this.storage.uploadFile(
      input.file!.buffer,
      storageKey,
      validated.mimeType,
    )

    try {
      const result = await this.ledger.withTransaction(async (tx) => {
        const locked = await this.payments.findByIdForUpdate(input.id, tx)
        if (!locked) {
          throw new NotFoundException('Payment not found')
        }
        assertProofAttachablePaymentStatus(locked.status)

        return this.payments.attachProofFile(
          {
            paymentId: locked.id,
            proofFile: {
              id: proofId,
              originalName: validated.originalName,
              mimeType: validated.mimeType,
              sizeBytes: validated.sizeBytes,
              storageKey,
              uploadedBy: input.actorId,
            },
          },
          tx,
        )
      })

      if (result.replacedStorageKey) {
        await this.deleteObjectSafely(result.replacedStorageKey)
      }
      return result.payment
    } catch (error) {
      await this.deleteObjectSafely(storageKey)
      throw error
    }
  }

  private async deleteObjectSafely(key: string): Promise<void> {
    try {
      await this.storage.deleteObject(key)
    } catch (error: unknown) {
      this.logger.error(
        `Failed to delete proof object ${key}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }
  }
}
