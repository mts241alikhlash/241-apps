import { randomUUID } from 'node:crypto'
import { ForbiddenException, Injectable, Logger } from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type {
  CashTransactionStatus,
  CategoryDirection,
} from '../../../../shared/domain/enums.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import {
  buildCashTransactionJournalLines,
  validateCashTransactionRefs,
} from '../../../domain/policies/cash-transaction.policy.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface CreateCashTransactionInput {
  direction: CategoryDirection
  transactionDate: Date
  cashAccountId: string
  fundId: string
  categoryId: string
  amountCents: bigint
  description: string
  counterparty?: string | null
  submitImmediately?: boolean
  approveImmediately?: boolean
  confirmOverBudget?: boolean
  actorId: string
  canApprove: boolean
  canSubmit: boolean
}

@Injectable()
export class CreateCashTransactionUseCase {
  private readonly logger = new Logger(CreateCashTransactionUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly transactions: ICashTransactionRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(
    input: CreateCashTransactionInput,
  ): Promise<CashTransactionRecord> {
    if (
      input.direction === 'OUTFLOW' &&
      input.approveImmediately &&
      !input.canApprove
    ) {
      throw new ForbiddenException(
        'Access denied. Required permissions: finance-transactions.approve',
      )
    }
    if (
      input.direction === 'OUTFLOW' &&
      !input.approveImmediately &&
      input.submitImmediately &&
      !input.canSubmit
    ) {
      throw new ForbiddenException(
        'Access denied. Required permissions: finance-transactions.submit',
      )
    }

    const created = await this.ledger.withTransaction(async (tx) => {
      const [cashAccount, fund, category] = await Promise.all([
        this.cashAccounts.findById(input.cashAccountId, tx),
        this.funds.findById(input.fundId, tx),
        this.categories.findById(input.categoryId, tx),
      ])

      const refs = validateCashTransactionRefs({
        direction: input.direction,
        amountCents: input.amountCents,
        description: input.description,
        counterparty: input.counterparty,
        cashAccount,
        fund,
        category,
      })

      const txId = randomUUID()
      const prefix = input.direction === 'INFLOW' ? 'KM' : 'KK'
      const shouldPostImmediately =
        input.direction === 'INFLOW' || Boolean(input.approveImmediately)

      if (shouldPostImmediately) {
        const documentNumber = await this.ledger.nextDocumentNumber(
          tx,
          prefix,
          input.transactionDate,
        )
        const now = new Date()
        const entry = await this.ledger.postJournal({
          entryDate: input.transactionDate,
          entryNumber: documentNumber,
          description: refs.description,
          sourceType:
            input.direction === 'INFLOW' ? 'CASH_INFLOW' : 'CASH_OUTFLOW',
          sourceId: txId,
          createdBy: input.actorId,
          checkBalances: input.direction === 'OUTFLOW',
          tx,
          lines: buildCashTransactionJournalLines({
            direction: input.direction,
            cashCoaAccountId: refs.cashAccount.coaAccountId,
            categoryCoaAccountId: refs.category.coaAccountId,
            fundId: refs.fund.id,
            categoryId: refs.category.id,
            amountCents: input.amountCents,
            description: refs.description,
            counterparty: refs.counterparty,
          }),
        })

        const budgetWarningConfirmed =
          input.direction === 'OUTFLOW' && Boolean(input.confirmOverBudget)

        return this.transactions.create(
          {
            id: txId,
            documentNumber,
            direction: input.direction,
            transactionDate: input.transactionDate,
            cashAccountId: refs.cashAccount.id,
            fundId: refs.fund.id,
            categoryId: refs.category.id,
            amountCents: input.amountCents,
            description: refs.description,
            counterparty: refs.counterparty,
            status: 'APPROVED',
            budgetWarningConfirmed,
            createdBy: input.actorId,
            submittedAt: null,
            approvedBy: input.actorId,
            approvedAt: now,
            journalEntryId: entry.id,
          },
          tx,
        )
      }

      await this.ledger.assertOpenPeriod(tx, input.transactionDate)
      const documentNumber = await this.ledger.nextDocumentNumber(
        tx,
        prefix,
        input.transactionDate,
      )
      const status: CashTransactionStatus = input.submitImmediately
        ? 'PENDING_APPROVAL'
        : 'DRAFT'

      return this.transactions.create(
        {
          id: txId,
          documentNumber,
          direction: input.direction,
          transactionDate: input.transactionDate,
          cashAccountId: refs.cashAccount.id,
          fundId: refs.fund.id,
          categoryId: refs.category.id,
          amountCents: input.amountCents,
          description: refs.description,
          counterparty: refs.counterparty,
          status,
          budgetWarningConfirmed: false,
          createdBy: input.actorId,
          submittedAt: input.submitImmediately ? new Date() : null,
          approvedBy: null,
          approvedAt: null,
          journalEntryId: null,
        },
        tx,
      )
    })

    const approvedOutflow =
      created.status === 'APPROVED' && created.direction === 'OUTFLOW'

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: approvedOutflow
        ? 'finance-transactions.approve'
        : 'finance-transactions.create',
      resource: 'finance-transactions',
      resourceId: created.id,
      metadata: {
        documentNumber: created.documentNumber,
        direction: created.direction,
        status: created.status,
        transactionDate: formatWibDate(created.transactionDate),
        ...(approvedOutflow && {
          journalEntryId: created.journalEntryId,
          budgetWarningConfirmed: created.budgetWarningConfirmed,
        }),
      },
    })

    return created
  }
}
