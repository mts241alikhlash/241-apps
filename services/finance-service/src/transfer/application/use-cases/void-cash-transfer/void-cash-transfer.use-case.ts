import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import { assertPostedTransferVoidable } from '../../../domain/policies/transfer.policy.js'
import { ICashTransferRepository } from '../../../domain/repositories/cash-transfer.repository.js'

export interface VoidCashTransferInput {
  id: string
  voidReason: string
  reversalDate?: Date
  actorId: string
}

@Injectable()
export class VoidCashTransferUseCase {
  private readonly logger = new Logger(VoidCashTransferUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly cashTransfers: ICashTransferRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: VoidCashTransferInput): Promise<CashTransferRecord> {
    const voidReason = input.voidReason.trim()
    if (voidReason.length === 0) {
      throw new BadRequestException('Void reason is required')
    }

    const voided = await this.ledger.withTransaction(async (tx) => {
      const existing = await this.cashTransfers.findByIdForUpdate(input.id, tx)
      if (!existing) {
        throw new NotFoundException('Cash transfer not found')
      }
      const journalEntryId = assertPostedTransferVoidable(
        existing.status,
        existing.journalEntryId,
      )

      await this.ledger.reverseJournal({
        journalEntryId,
        reversedBy: input.actorId,
        reversalDate: input.reversalDate,
        description: voidReason,
        checkBalances: true,
        tx,
      })

      return this.cashTransfers.markVoided({ id: existing.id, voidReason }, tx)
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-transactions.void',
      resource: 'finance-cash-transfers',
      resourceId: voided.id,
      metadata: {
        documentNumber: voided.documentNumber,
        transferDate: formatWibDate(voided.transferDate),
        voidReason,
      },
    })

    return voided
  }
}
