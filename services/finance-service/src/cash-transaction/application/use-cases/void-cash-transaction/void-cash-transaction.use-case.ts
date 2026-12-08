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
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import { assertVoidableStatus } from '../../../domain/policies/cash-transaction.policy.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface VoidCashTransactionInput {
  id: string
  voidReason: string
  reversalDate?: Date
  actorId: string
}

@Injectable()
export class VoidCashTransactionUseCase {
  private readonly logger = new Logger(VoidCashTransactionUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly transactions: ICashTransactionRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: VoidCashTransactionInput,
  ): Promise<CashTransactionRecord> {
    const voidReason = input.voidReason.trim()
    if (voidReason.length === 0) {
      throw new BadRequestException('Void reason is required')
    }

    const voided = await this.ledger.withTransaction(async (tx) => {
      const existing = await this.transactions.findByIdForUpdate(input.id, tx)
      if (!existing) {
        throw new NotFoundException('Cash transaction not found')
      }
      const journalEntryId = assertVoidableStatus(
        existing.status,
        existing.journalEntryId,
      )

      const activeDeposit =
        await this.transactions.findActiveDepositForCashTransaction(
          existing.id,
          tx,
        )
      if (
        activeDeposit &&
        (activeDeposit.status === 'SUBMITTED' ||
          activeDeposit.status === 'RECEIVED')
      ) {
        throw new ConflictException(
          `Transaksi kas sudah masuk setoran ${activeDeposit.depositNumber} (${activeDeposit.status}) dan tidak dapat dibatalkan`,
        )
      }

      await this.ledger.reverseJournal({
        journalEntryId,
        reversedBy: input.actorId,
        reversalDate: input.reversalDate,
        description: voidReason,
        checkBalances: true,
        tx,
      })

      return this.transactions.void({ id: existing.id, voidReason }, tx)
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-transactions.void',
      resource: 'finance-transactions',
      resourceId: voided.id,
      metadata: {
        documentNumber: voided.documentNumber,
        journalEntryId: voided.journalEntryId,
        transactionDate: formatWibDate(voided.transactionDate),
        voidReason,
      },
    })

    return voided
  }
}
