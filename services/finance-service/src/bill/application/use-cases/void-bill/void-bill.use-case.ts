import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import { assertBillVoidable } from '../../../domain/policies/bill.policy.js'
import { IBillRepository } from '../../../domain/repositories/bill.repository.js'

export interface VoidBillInput {
  id: string
  voidReason: string
  reversalDate?: Date
  actorId: string
}

@Injectable()
export class VoidBillUseCase {
  private readonly logger = new Logger(VoidBillUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly bills: IBillRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: VoidBillInput): Promise<StudentBillRecord> {
    const voidReason = input.voidReason.trim()
    if (voidReason.length === 0) {
      throw new BadRequestException('Void reason is required')
    }

    const voided = await this.ledger.withTransaction(async (tx) => {
      const bill = await this.bills.findByIdForUpdate(input.id, tx)
      if (!bill) {
        throw new NotFoundException('Bill not found')
      }
      assertBillVoidable(bill)

      const adjustmentJournalIds = [
        ...new Set(bill.adjustments.map((adj) => adj.journalEntryId)),
      ]
      for (const journalEntryId of adjustmentJournalIds) {
        await this.ledger.reverseJournal({
          journalEntryId,
          reversedBy: input.actorId,
          reversalDate: input.reversalDate,
          description: voidReason,
          checkBalances: false,
          tx,
        })
      }

      if (bill.issueJournalEntryId) {
        await this.ledger.reverseJournal({
          journalEntryId: bill.issueJournalEntryId,
          reversedBy: input.actorId,
          reversalDate: input.reversalDate,
          description: voidReason,
          checkBalances: false,
          tx,
        })
      }

      return this.bills.markVoided({ id: bill.id, voidReason }, tx)
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-bills.void',
      resource: 'finance-bills',
      resourceId: voided.id,
      metadata: {
        billNumber: voided.billNumber,
        issueJournalEntryId: voided.issueJournalEntryId,
        voidReason,
      },
    })

    return voided
  }
}
