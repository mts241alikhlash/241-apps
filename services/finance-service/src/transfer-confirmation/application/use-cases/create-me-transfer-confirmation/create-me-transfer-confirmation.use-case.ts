import { randomUUID } from 'node:crypto'
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { computeBillItemRemainingCents } from '../../../../bill/domain/policies/bill.policy.js'
import { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { validateProofFile } from '../../../../core/storage/proof-file.validator.js'
import {
  buildProofStorageKey,
  StorageService,
} from '../../../../core/storage/storage.service.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import {
  assertPositiveCents,
  centsToNumber,
  sumCents,
} from '../../../../shared/domain/money.policy.js'
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'

export interface TransferConfirmationItemInput {
  billId: string
  billItemId: string
  amountCents: bigint
}

export interface CreateMeTransferConfirmationInput {
  payerUserId: string
  targetCashAccountId: string
  transferDate: Date
  items: readonly TransferConfirmationItemInput[]
  note?: string | null
  file?: {
    buffer: Buffer
    size: number
    originalName: string
  }
}

@Injectable()
export class CreateMeTransferConfirmationUseCase {
  private readonly logger = new Logger(CreateMeTransferConfirmationUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly confirmations: ITransferConfirmationRepository,
    private readonly bills: IBillRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly storage: StorageService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: CreateMeTransferConfirmationInput,
  ): Promise<TransferConfirmationRecord> {
    if (input.items.length === 0) {
      throw new BadRequestException('Minimal satu item tagihan wajib dipilih')
    }
    const seenItemIds = new Set<string>()
    for (const item of input.items) {
      assertPositiveCents(item.amountCents, 'amount')
      if (seenItemIds.has(item.billItemId)) {
        throw new BadRequestException(
          'Item tagihan duplikat tidak diperbolehkan',
        )
      }
      seenItemIds.add(item.billItemId)
    }

    const validatedProof = validateProofFile(input.file)

    const cashAccount = await this.cashAccounts.findById(
      input.targetCashAccountId,
    )
    if (!cashAccount?.isActive) {
      throw new NotFoundException('Rekening bank tujuan tidak ditemukan')
    }
    if (cashAccount.type !== 'BANK') {
      throw new BadRequestException(
        'Konfirmasi transfer hanya boleh ditujukan ke rekening bank',
      )
    }

    const billIds = [...new Set(input.items.map((item) => item.billId))]
    const loadedBills = await this.bills.findByIds(billIds)
    const billsById = new Map(loadedBills.map((bill) => [bill.id, bill]))

    for (const item of input.items) {
      const bill = billsById.get(item.billId)
      if (bill?.payerUserId !== input.payerUserId) {
        throw new NotFoundException('Tagihan tidak ditemukan')
      }
      if (bill.status === 'VOIDED') {
        throw new ConflictException(
          'Tagihan yang sudah dibatalkan tidak bisa dikonfirmasi',
        )
      }
      const billItem = bill.items.find(
        (candidate) => candidate.id === item.billItemId,
      )
      if (!billItem) {
        throw new NotFoundException('Item tagihan tidak ditemukan')
      }
      if (billItem.isVoided) {
        throw new ConflictException(
          'Item tagihan yang sudah dibatalkan tidak bisa dikonfirmasi',
        )
      }
      const remainingCents = computeBillItemRemainingCents(billItem)
      if (item.amountCents > remainingCents) {
        throw new ConflictException(
          `Nominal transfer melebihi sisa tagihan pada ${billItem.description}`,
        )
      }
    }

    const totalAmountCents = sumCents(
      input.items.map((item) => item.amountCents),
    )
    const note = input.note?.trim() || null
    const proofId = randomUUID()
    const storageKey = buildProofStorageKey(proofId)

    await this.storage.uploadFile(
      input.file!.buffer,
      storageKey,
      validatedProof.mimeType,
    )

    let created: TransferConfirmationRecord
    try {
      created = await this.ledger.withTransaction(async (tx) => {
        const confirmationNumber = await this.ledger.nextDocumentNumber(
          tx,
          'TRF',
          input.transferDate,
        )
        return this.confirmations.createWithProofAndItems(
          {
            id: randomUUID(),
            confirmationNumber,
            payerUserId: input.payerUserId,
            targetCashAccountId: cashAccount.id,
            transferDate: input.transferDate,
            amountCents: totalAmountCents,
            note,
            proofFile: {
              id: proofId,
              originalName: validatedProof.originalName,
              mimeType: validatedProof.mimeType,
              sizeBytes: validatedProof.sizeBytes,
              storageKey,
              uploadedBy: input.payerUserId,
            },
            items: input.items.map((item) => ({
              id: randomUUID(),
              billId: item.billId,
              billItemId: item.billItemId,
              amountCents: item.amountCents,
            })),
          },
          tx,
        )
      })
    } catch (error) {
      await this.deleteObjectSafely(storageKey)
      throw error
    }

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.payerUserId,
      action: 'finance-transfer-confirmations.create',
      resource: 'finance-transfer-confirmations',
      resourceId: created.id,
      metadata: {
        confirmationNumber: created.confirmationNumber,
        targetCashAccountId: created.targetCashAccountId,
        transferDate: formatWibDate(created.transferDate),
        amount: centsToNumber(created.amountCents),
      },
    })

    return created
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
