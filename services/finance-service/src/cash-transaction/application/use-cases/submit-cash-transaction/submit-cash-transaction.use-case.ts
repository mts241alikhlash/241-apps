import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import {
  assertSubmittableStatus,
  validateCashTransactionRefs,
} from '../../../domain/policies/cash-transaction.policy.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface SubmitCashTransactionInput {
  id: string
  actorId: string
}

@Injectable()
export class SubmitCashTransactionUseCase {
  private readonly logger = new Logger(SubmitCashTransactionUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly transactions: ICashTransactionRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: SubmitCashTransactionInput,
  ): Promise<CashTransactionRecord> {
    const submitted = await this.ledger.withTransaction(async (tx) => {
      const existing = await this.transactions.findByIdForUpdate(input.id, tx)
      if (!existing) {
        throw new NotFoundException('Cash transaction not found')
      }
      assertSubmittableStatus(existing.direction, existing.status)

      const [cashAccount, fund, category] = await Promise.all([
        this.cashAccounts.findById(existing.cashAccountId, tx),
        this.funds.findById(existing.fundId, tx),
        this.categories.findById(existing.categoryId, tx),
      ])

      validateCashTransactionRefs({
        direction: existing.direction,
        amountCents: existing.amountCents,
        description: existing.description,
        counterparty: existing.counterparty,
        cashAccount,
        fund,
        category,
      })

      await this.ledger.assertOpenPeriod(tx, existing.transactionDate)

      return this.transactions.submit(
        { id: existing.id, submittedAt: new Date() },
        tx,
      )
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-transactions.submit',
      resource: 'finance-transactions',
      resourceId: submitted.id,
      metadata: {
        documentNumber: submitted.documentNumber,
        transactionDate: formatWibDate(submitted.transactionDate),
      },
    })

    return submitted
  }
}
