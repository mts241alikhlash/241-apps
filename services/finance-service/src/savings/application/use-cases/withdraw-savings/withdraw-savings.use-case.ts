import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import {
  assertPositiveCents,
  centsToNumber,
} from '../../../../shared/domain/money.policy.js'
import type { StudentSavingsTransactionRecord } from '../../../domain/entities/savings.entity.js'
import {
  buildSavingsWithdrawalJournalLines,
  validateSavingsWithdrawalContext,
} from '../../../domain/policies/savings.policy.js'
import { ISavingsRepository } from '../../../domain/repositories/savings.repository.js'
import { SavingsReferenceService } from '../../services/savings-reference.service.js'

export interface WithdrawSavingsInput {
  userId: string
  transactionDate: Date
  cashAccountId: string
  amountCents: bigint
  note?: string | null
  actorId: string
}

@Injectable()
export class WithdrawSavingsUseCase {
  private readonly logger = new Logger(WithdrawSavingsUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly savings: ISavingsRepository,
    private readonly refs: SavingsReferenceService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: WithdrawSavingsInput,
  ): Promise<StudentSavingsTransactionRecord> {
    assertPositiveCents(input.amountCents, 'amount')
    const note = input.note?.trim() || null

    const student = await this.refs.resolveStudentByUserId(input.userId)
    const studentLabel = student.fullName?.trim() || student.nis

    const created = await this.ledger.withTransaction(async (tx) => {
      const account = await this.savings.findAccountByUserIdForUpdate(
        input.userId,
        tx,
      )
      const { cashAccount, savingsFund, savingsLiabilityAccount } =
        await this.refs.loadSavingsSystemRefs(input.cashAccountId, tx)

      const validated = validateSavingsWithdrawalContext({
        account,
        cashAccount,
        savingsFund,
        savingsLiabilityAccount,
        amountCents: input.amountCents,
      })

      const txId = randomUUID()
      const description = `Penarikan tabungan (${studentLabel})`
      const journal = await this.ledger.postJournal({
        entryDate: input.transactionDate,
        docPrefix: 'TAB',
        description,
        sourceType: 'SAVINGS_WITHDRAWAL',
        sourceId: txId,
        createdBy: input.actorId,
        checkBalances: true,
        tx,
        lines: buildSavingsWithdrawalJournalLines({
          cashCoaAccountId: validated.cashAccount.coaAccountId,
          savingsLiabilityCoaId: validated.savingsLiabilityAccount.id,
          savingsFundId: validated.savingsFund.id,
          amountCents: input.amountCents,
          memo: description,
        }),
      })

      return this.savings.recordTransactionAndRecalculate(
        {
          id: txId,
          slipNumber: journal.entryNumber,
          savingsAccountId: validated.account.id,
          transactionDate: input.transactionDate,
          type: 'WITHDRAWAL',
          cashAccountId: validated.cashAccount.id,
          amountCents: input.amountCents,
          balanceAfterCents:
            validated.account.currentBalanceCents - input.amountCents,
          note,
          processedBy: input.actorId,
          journalEntryId: journal.id,
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-savings.withdraw',
      resource: 'finance-savings',
      resourceId: created.id,
      metadata: {
        slipNumber: created.slipNumber,
        studentUserId: input.userId,
        transactionDate: formatWibDate(created.transactionDate),
        amount: centsToNumber(created.amountCents),
        balanceAfter: centsToNumber(created.balanceAfterCents),
        journalEntryId: created.journalEntryId,
      },
    })

    return created
  }
}
