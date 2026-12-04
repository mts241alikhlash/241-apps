import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { JournalSourceType } from '../../../../shared/domain/enums.js'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import { IJournalRepository } from '../../../domain/repositories/journal.repository.js'

const SUBLEDGER_VOID_ENDPOINTS: Partial<Record<JournalSourceType, string>> = {
  CASH_INFLOW: '/finance-transactions/:id/void',
  CASH_OUTFLOW: '/finance-transactions/:id/void',
  CASH_TRANSFER: '/finance-cash-transfers/:id/void',
  FUND_TRANSFER: '/finance-fund-transfers/:id/void',
  BILL_ISSUE: '/finance-bills/:id/void',
  BILL_PAYMENT: '/finance-payments/:id/void',
  BILL_WAIVER: '/finance-bills/:id/void',
  BILL_WRITEOFF: '/finance-bills/:id/void',
  SAVINGS_DEPOSIT: '/finance-savings/transactions/:id/void',
  SAVINGS_WITHDRAWAL: '/finance-savings/transactions/:id/void',
}

function resolveSubledgerVoidEndpoint(
  entry: Pick<JournalEntryRecord, 'sourceType' | 'sourceId' | 'entryNumber'>,
): string | undefined {
  const mapped = SUBLEDGER_VOID_ENDPOINTS[entry.sourceType]
  if (mapped) return mapped
  if (entry.sourceType === 'OPENING_BALANCE' && entry.sourceId !== null) {
    return entry.entryNumber.startsWith('TAB-')
      ? '/finance-savings/transactions/:id/void'
      : '/finance-bills/:id/void'
  }
  return undefined
}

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
    private readonly journals: IJournalRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: ReverseJournalUseCaseInput,
  ): Promise<JournalEntryRecord> {
    const reason = input.reason.trim()
    if (reason.length === 0) {
      throw new BadRequestException('Reversal reason is required')
    }

    const existing = await this.journals.findById(input.journalEntryId)
    if (!existing) {
      throw new NotFoundException('Journal entry not found')
    }

    const voidEndpoint = resolveSubledgerVoidEndpoint(existing)
    if (voidEndpoint) {
      throw new ConflictException(
        `Journal entries from ${existing.sourceType} cannot be reversed directly; use ${voidEndpoint}`,
      )
    }

    const reversal = await this.ledger.reverseJournal({
      journalEntryId: input.journalEntryId,
      reversedBy: input.actorId,
      reversalDate: input.reversalDate,
      description: reason,
      checkBalances: true,
    })

    await safeWriteAudit(this.logger, this.auditLog, {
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
