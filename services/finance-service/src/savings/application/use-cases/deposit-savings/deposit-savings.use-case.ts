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
  buildSavingsDepositJournalLines,
  validateSavingsDepositContext,
} from '../../../domain/policies/savings.policy.js'
import { ISavingsRepository } from '../../../domain/repositories/savings.repository.js'
import { SavingsReferenceService } from '../../services/savings-reference.service.js'

export interface DepositSavingsInput {
  userId: string
  transactionDate: Date
  cashAccountId: string
  amountCents: bigint
  isOpeningBalance?: boolean
  note?: string | null
  actorId: string
}

@Injectable()
export class DepositSavingsUseCase {
  private readonly logger = new Logger(DepositSavingsUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly savings: ISavingsRepository,
    private readonly refs: SavingsReferenceService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: DepositSavingsInput,
  ): Promise<StudentSavingsTransactionRecord> {
    assertPositiveCents(input.amountCents, 'amount')
    const note = input.note?.trim() || null
    const isOpeningBalance = Boolean(input.isOpeningBalance)

    const student = await this.refs.resolveStudentByUserId(input.userId)
    const studentLabel = student.fullName?.trim() || student.nis

    const created = await this.ledger.withTransaction(async (tx) => {
      const account = await this.savings.findOrCreateAccountForUpdate(
        input.userId,
        tx,
      )
      const { cashAccount, savingsFund, savingsLiabilityAccount } =
        await this.refs.loadSavingsSystemRefs(input.cashAccountId, tx)

      const validated = validateSavingsDepositContext({
        account,
        cashAccount,
        savingsFund,
        savingsLiabilityAccount,
        amountCents: input.amountCents,
      })

      const txId = randomUUID()
      const description = `${isOpeningBalance ? 'Saldo awal tabungan' : 'Setoran tabungan'} (${studentLabel})`
      const journal = await this.ledger.postJournal({
        entryDate: input.transactionDate,
        docPrefix: 'TAB',
        description,
        sourceType: isOpeningBalance ? 'OPENING_BALANCE' : 'SAVINGS_DEPOSIT',
        sourceId: txId,
        createdBy: input.actorId,
        checkBalances: false,
        tx,
        lines: buildSavingsDepositJournalLines({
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
          type: isOpeningBalance ? 'OPENING_BALANCE' : 'DEPOSIT',
          cashAccountId: validated.cashAccount.id,
          amountCents: input.amountCents,
          balanceAfterCents:
            validated.account.currentBalanceCents + input.amountCents,
          note,
          processedBy: input.actorId,
          journalEntryId: journal.id,
        },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-savings.deposit',
      resource: 'finance-savings',
      resourceId: created.id,
      metadata: {
        slipNumber: created.slipNumber,
        studentUserId: input.userId,
        type: created.type,
        transactionDate: formatWibDate(created.transactionDate),
        amount: centsToNumber(created.amountCents),
        balanceAfter: centsToNumber(created.balanceAfterCents),
        journalEntryId: created.journalEntryId,
      },
    })

    return created
  }
}
