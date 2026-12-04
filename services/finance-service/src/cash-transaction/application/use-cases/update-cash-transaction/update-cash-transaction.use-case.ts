import { Injectable, NotFoundException } from '@nestjs/common'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import {
  assertEditableStatus,
  validateCashTransactionRefs,
} from '../../../domain/policies/cash-transaction.policy.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

export interface UpdateCashTransactionInput {
  transactionDate?: Date
  cashAccountId?: string
  fundId?: string
  categoryId?: string
  amountCents?: bigint
  description?: string
  counterparty?: string | null
}

@Injectable()
export class UpdateCashTransactionUseCase {
  constructor(
    private readonly ledger: ILedgerPort,
    private readonly transactions: ICashTransactionRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
  ) {}

  async execute(
    id: string,
    input: UpdateCashTransactionInput,
  ): Promise<CashTransactionRecord> {
    return this.ledger.withTransaction(async (tx) => {
      const existing = await this.transactions.findByIdForUpdate(id, tx)
      if (!existing) {
        throw new NotFoundException('Cash transaction not found')
      }
      assertEditableStatus(existing.status)

      const nextTransactionDate =
        input.transactionDate ?? existing.transactionDate
      const nextCashAccountId = input.cashAccountId ?? existing.cashAccountId
      const nextFundId = input.fundId ?? existing.fundId
      const nextCategoryId = input.categoryId ?? existing.categoryId
      const nextAmountCents = input.amountCents ?? existing.amountCents
      const nextDescription = input.description ?? existing.description
      const nextCounterparty =
        input.counterparty !== undefined
          ? input.counterparty
          : existing.counterparty

      const [cashAccount, fund, category] = await Promise.all([
        this.cashAccounts.findById(nextCashAccountId, tx),
        this.funds.findById(nextFundId, tx),
        this.categories.findById(nextCategoryId, tx),
      ])

      const refs = validateCashTransactionRefs({
        direction: existing.direction,
        amountCents: nextAmountCents,
        description: nextDescription,
        counterparty: nextCounterparty,
        cashAccount,
        fund,
        category,
      })

      await this.ledger.assertOpenPeriod(tx, nextTransactionDate)

      return this.transactions.update(
        id,
        {
          transactionDate: nextTransactionDate,
          cashAccountId: refs.cashAccount.id,
          fundId: refs.fund.id,
          categoryId: refs.category.id,
          amountCents: nextAmountCents,
          description: refs.description,
          counterparty: refs.counterparty,
          status: 'DRAFT',
          rejectionReason: null,
        },
        tx,
      )
    })
  }
}
