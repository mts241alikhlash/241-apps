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
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'
import { assertPostedTransferVoidable } from '../../../domain/policies/transfer.policy.js'
import { IFundTransferRepository } from '../../../domain/repositories/fund-transfer.repository.js'

export interface VoidFundTransferInput {
  id: string
  voidReason: string
  reversalDate?: Date
  actorId: string
}

@Injectable()
export class VoidFundTransferUseCase {
  private readonly logger = new Logger(VoidFundTransferUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly fundTransfers: IFundTransferRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: VoidFundTransferInput): Promise<FundTransferRecord> {
    const voidReason = input.voidReason.trim()
    if (voidReason.length === 0) {
      throw new BadRequestException('Void reason is required')
    }

    const voided = await this.ledger.withTransaction(async (tx) => {
      const existing = await this.fundTransfers.findByIdForUpdate(input.id, tx)
      if (!existing) {
        throw new NotFoundException('Fund transfer not found')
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

      return this.fundTransfers.markVoided({ id: existing.id, voidReason }, tx)
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-fund-transfers.manage',
      resource: 'finance-fund-transfers',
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
