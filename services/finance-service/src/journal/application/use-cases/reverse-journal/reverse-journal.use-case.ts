import { BadRequestException, Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import { safeWriteJournalAudit } from '../../services/journal-audit.helper.js'

export interface ReverseJournalUseCaseInput {
  journalEntryId: string
  reason: string
  reversalDate?: Date
  actorId: string
}

@Injectable()
export class ReverseJournalUseCase {
  private readonly logger = new Logger(ReverseJournalUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: ReverseJournalUseCaseInput,
  ): Promise<JournalEntryRecord> {
    const reason = input.reason.trim()
    if (reason.length === 0) {
      throw new BadRequestException('Reversal reason is required')
    }

    const reversal = await this.ledger.reverseJournal({
      journalEntryId: input.journalEntryId,
      reversedBy: input.actorId,
      reversalDate: input.reversalDate,
      description: reason,
      checkBalances: true,
    })

    await safeWriteJournalAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-journals.reverse',
      resource: 'finance-journals',
      resourceId: reversal.id,
      metadata: {
        entryNumber: reversal.entryNumber,
        reversesEntryId: input.journalEntryId,
        entryDate: formatWibDate(reversal.entryDate),
        reason,
      },
    })

    return reversal
  }
}
