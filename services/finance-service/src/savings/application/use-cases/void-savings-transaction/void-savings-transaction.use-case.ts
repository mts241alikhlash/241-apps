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
import type { StudentSavingsTransactionRecord } from '../../../domain/entities/savings.entity.js'
import { assertSavingsTxVoidable } from '../../../domain/policies/savings.policy.js'
import { ISavingsRepository } from '../../../domain/repositories/savings.repository.js'

export interface VoidSavingsTransactionInput {
  id: string
  voidReason: string
  reversalDate?: Date
  actorId: string
}

@Injectable()
export class VoidSavingsTransactionUseCase {
  private readonly logger = new Logger(VoidSavingsTransactionUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly savings: ISavingsRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: VoidSavingsTransactionInput,
  ): Promise<StudentSavingsTransactionRecord> {
    const voidReason = input.voidReason.trim()
    if (voidReason.length === 0) {
      throw new BadRequestException('Void reason is required')
    }

    const voided = await this.ledger.withTransaction(async (tx) => {
      const account = await this.savings.findAccountByTransactionIdForUpdate(
        input.id,
        tx,
      )
      if (!account) {
        throw new NotFoundException('Savings transaction not found')
      }

      const txRecord = await this.savings.findTransactionById(input.id, tx)
      if (!txRecord) {
        throw new NotFoundException('Savings transaction not found')
      }

      assertSavingsTxVoidable(txRecord, account)

      const activeDeposit =
        await this.savings.findActiveDepositForSavingsTransaction(
          txRecord.id,
          tx,
        )
      if (
        activeDeposit &&
        (activeDeposit.status === 'SUBMITTED' ||
          activeDeposit.status === 'RECEIVED')
      ) {
        throw new ConflictException(
          `Transaksi tabungan sudah masuk setoran ${activeDeposit.depositNumber} (${activeDeposit.status}) dan tidak dapat dibatalkan`,
        )
      }

      const isDepositLike =
        txRecord.type === 'DEPOSIT' || txRecord.type === 'OPENING_BALANCE'

      await this.ledger.reverseJournal({
        journalEntryId: txRecord.journalEntryId,
        reversedBy: input.actorId,
        reversalDate: input.reversalDate,
        description: voidReason,
        checkBalances: isDepositLike,
        tx,
      })

      return this.savings.markVoidedAndRecalculate(
        {
          id: txRecord.id,
          savingsAccountId: account.id,
          voidReason,
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-savings.void',
      resource: 'finance-savings',
      resourceId: voided.id,
      metadata: {
        slipNumber: voided.slipNumber,
        journalEntryId: voided.journalEntryId,
        transactionDate: formatWibDate(voided.transactionDate),
        voidReason,
      },
    })

    return voided
  }
}
