import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { IBudgetCheckPort } from '../../../../budget/domain/repositories/budget-check.port.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import {
  assertApprovableStatus,
  assertOverBudgetConfirmed,
  buildCashTransactionJournalLines,
  buildOverBudgetAuditMetadata,
  validateCashTransactionRefs,
} from '../../../domain/policies/cash-transaction.policy.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface ApproveCashTransactionInput {
  id: string
  actorId: string
  confirmOverBudget?: boolean
}

@Injectable()
export class ApproveCashTransactionUseCase {
  private readonly logger = new Logger(ApproveCashTransactionUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly transactions: ICashTransactionRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
    private readonly budgetCheck: IBudgetCheckPort,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: ApproveCashTransactionInput,
  ): Promise<CashTransactionRecord> {
    const { approved, overBudgetCheck } = await this.ledger.withTransaction(
      async (tx) => {
        const existing = await this.transactions.findByIdForUpdate(input.id, tx)
        if (!existing) {
          throw new NotFoundException('Cash transaction not found')
        }
        assertApprovableStatus(existing.direction, existing.status)

        const [cashAccount, fund, category] = await Promise.all([
          this.cashAccounts.findById(existing.cashAccountId, tx),
          this.funds.findById(existing.fundId, tx),
          this.categories.findById(existing.categoryId, tx),
        ])

        const refs = validateCashTransactionRefs({
          direction: existing.direction,
          amountCents: existing.amountCents,
          description: existing.description,
          counterparty: existing.counterparty,
          cashAccount,
          fund,
          category,
        })

        const check = await this.budgetCheck.checkOutflow({
          transactionDate: existing.transactionDate,
          fundId: refs.fund.id,
          categoryId: refs.category.id,
          amountCents: existing.amountCents,
          tx,
        })
        assertOverBudgetConfirmed(check, input.confirmOverBudget)

        const entry = await this.ledger.postJournal({
          entryDate: existing.transactionDate,
          entryNumber: existing.documentNumber,
          description: refs.description,
          sourceType: 'CASH_OUTFLOW',
          sourceId: existing.id,
          createdBy: input.actorId,
          checkBalances: true,
          tx,
          lines: buildCashTransactionJournalLines({
            direction: 'OUTFLOW',
            cashCoaAccountId: refs.cashAccount.coaAccountId,
            categoryCoaAccountId: refs.category.coaAccountId,
            fundId: refs.fund.id,
            categoryId: refs.category.id,
            amountCents: existing.amountCents,
            description: refs.description,
            counterparty: refs.counterparty,
          }),
        })

        const record = await this.transactions.approve(
          {
            id: existing.id,
            approvedBy: input.actorId,
            approvedAt: new Date(),
            journalEntryId: entry.id,
            budgetWarningConfirmed: Boolean(input.confirmOverBudget),
          },
          tx,
        )

        return { approved: record, overBudgetCheck: check }
      },
    )

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-transactions.approve',
      resource: 'finance-transactions',
      resourceId: approved.id,
      metadata: {
        documentNumber: approved.documentNumber,
        journalEntryId: approved.journalEntryId,
        transactionDate: formatWibDate(approved.transactionDate),
        budgetWarningConfirmed: approved.budgetWarningConfirmed,
        ...buildOverBudgetAuditMetadata(overBudgetCheck),
      },
    })

    return approved
  }
}
