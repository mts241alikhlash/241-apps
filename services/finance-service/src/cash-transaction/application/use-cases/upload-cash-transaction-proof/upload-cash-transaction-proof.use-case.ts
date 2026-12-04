import { randomUUID } from 'node:crypto'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import {
  buildProofStorageKey,
  StorageService,
} from '../../../../core/storage/storage.service.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import { assertProofAttachableStatus } from '../../../domain/policies/cash-transaction.policy.js'
import { validateProofFile } from '../../../domain/policies/proof-file.policy.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface UploadCashTransactionProofInput {
  id: string
  actorId: string
  file?: {
    buffer: Buffer
    size: number
    originalName: string
  }
}

@Injectable()
export class UploadCashTransactionProofUseCase {
  private readonly logger = new Logger(UploadCashTransactionProofUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly transactions: ICashTransactionRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(
    input: UploadCashTransactionProofInput,
  ): Promise<CashTransactionRecord> {
    const validated = validateProofFile(input.file)

    const existing = await this.transactions.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Cash transaction not found')
    }
    assertProofAttachableStatus(existing.status)

    const proofId = randomUUID()
    const storageKey = buildProofStorageKey(proofId)
    await this.storage.uploadFile(
      input.file!.buffer,
      storageKey,
      validated.mimeType,
    )

    try {
      const result = await this.ledger.withTransaction(async (tx) => {
        const locked = await this.transactions.findByIdForUpdate(input.id, tx)
        if (!locked) {
          throw new NotFoundException('Cash transaction not found')
        }
        assertProofAttachableStatus(locked.status)

        return this.transactions.attachProofFile(
          {
            transactionId: locked.id,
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
      return result.transaction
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
