import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { BudgetCheckResult } from '../../../budget/domain/repositories/budget-check.port.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type {
  CashTransactionStatus,
  CategoryDirection,
} from '../../../shared/domain/enums.js'
import {
  assertPositiveCents,
  centsToNumber,
} from '../../../shared/domain/money.policy.js'

export interface ValidatedCashTransactionRefs {
  cashAccount: CashAccount
  fund: Fund
  category: TransactionCategory
  description: string
  counterparty: string | null
}

export function normalizeCounterparty(value?: string | null): string | null {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : null
}

export function validateCashTransactionRefs(input: {
  direction: CategoryDirection
  amountCents: bigint
  description: string
  counterparty?: string | null
  cashAccount: CashAccount | null
  fund: Fund | null
  category: TransactionCategory | null
}): ValidatedCashTransactionRefs {
  const description = input.description.trim()
  if (description.length === 0) {
    throw new BadRequestException('Transaction description is required')
  }
  assertPositiveCents(input.amountCents, 'amount')

  if (!input.cashAccount) {
    throw new NotFoundException('Cash account not found')
  }
  if (!input.cashAccount.isActive) {
    throw new BadRequestException('Cash account is inactive')
  }

  if (!input.fund) {
    throw new NotFoundException('Fund not found')
  }
  if (input.fund.kind === 'SAVINGS') {
    throw new ApiConflictException(
      'SAVINGS_TRANSFER_FORBIDDEN',
      'Daily cash transactions cannot target a SAVINGS fund',
    )
  }
  if (!input.fund.isActive) {
    throw new BadRequestException('Fund is inactive')
  }

  if (!input.category) {
    throw new NotFoundException('Transaction category not found')
  }
  if (input.category.fundId !== input.fund.id) {
    throw new BadRequestException(
      'Transaction category does not belong to the selected fund',
    )
  }
  if (!input.category.isActive) {
    throw new BadRequestException('Transaction category is inactive')
  }
  if (input.category.direction !== input.direction) {
    throw new BadRequestException(
      'Transaction category direction does not match transaction direction',
    )
  }

  return {
    cashAccount: input.cashAccount,
    fund: input.fund,
    category: input.category,
    description,
    counterparty: normalizeCounterparty(input.counterparty),
  }
}

export function buildCashTransactionJournalLines(input: {
  direction: CategoryDirection
  cashCoaAccountId: string
  categoryCoaAccountId: string
  fundId: string
  categoryId: string
  amountCents: bigint
  description: string
  counterparty: string | null
}): PostJournalLineInput[] {
  const cashMemo = input.counterparty ?? input.description
  if (input.direction === 'INFLOW') {
    return [
      {
        accountId: input.cashCoaAccountId,
        fundId: input.fundId,
        debitCents: input.amountCents,
        creditCents: 0n,
        memo: cashMemo,
      },
      {
        accountId: input.categoryCoaAccountId,
        fundId: input.fundId,
        categoryId: input.categoryId,
        debitCents: 0n,
        creditCents: input.amountCents,
        memo: input.description,
      },
    ]
  }
  return [
    {
      accountId: input.categoryCoaAccountId,
      fundId: input.fundId,
      categoryId: input.categoryId,
      debitCents: input.amountCents,
      creditCents: 0n,
      memo: cashMemo,
    },
    {
      accountId: input.cashCoaAccountId,
      fundId: input.fundId,
      debitCents: 0n,
      creditCents: input.amountCents,
      memo: input.description,
    },
  ]
}

export function assertEditableStatus(status: CashTransactionStatus): void {
  if (status !== 'DRAFT' && status !== 'REJECTED') {
    throw new ConflictException(
      'Only DRAFT or REJECTED cash transactions can be edited',
    )
  }
}

export function assertSubmittableStatus(
  direction: CategoryDirection,
  status: CashTransactionStatus,
): void {
  if (direction !== 'OUTFLOW') {
    throw new ConflictException('Only OUTFLOW transactions can be submitted')
  }
  if (status !== 'DRAFT' && status !== 'REJECTED') {
    throw new ConflictException(
      'Only DRAFT or REJECTED cash transactions can be submitted',
    )
  }
}

export function assertApprovableStatus(
  direction: CategoryDirection,
  status: CashTransactionStatus,
): void {
  if (direction !== 'OUTFLOW') {
    throw new ConflictException('Only OUTFLOW transactions can be approved')
  }
  if (status !== 'PENDING_APPROVAL') {
    throw new ConflictException(
      'Only PENDING_APPROVAL cash transactions can be approved',
    )
  }
}

export function assertRejectableStatus(status: CashTransactionStatus): void {
  if (status !== 'PENDING_APPROVAL') {
    throw new ConflictException(
      'Only PENDING_APPROVAL cash transactions can be rejected',
    )
  }
}

export function assertVoidableStatus(
  status: CashTransactionStatus,
  journalEntryId: string | null,
): string {
  if (status !== 'APPROVED' || !journalEntryId) {
    throw new ConflictException('Only APPROVED cash transactions can be voided')
  }
  return journalEntryId
}

export function assertProofAttachableStatus(
  status: CashTransactionStatus,
): void {
  if (status === 'VOIDED') {
    throw new ConflictException(
      'Cannot attach proof file to a VOIDED cash transaction',
    )
  }
}

export function assertOverBudgetConfirmed(
  budgetCheck: BudgetCheckResult,
  confirmOverBudget?: boolean,
): void {
  if (budgetCheck.exceeded && !confirmOverBudget) {
    throw new ApiConflictException(
      'OVER_BUDGET_CONFIRMATION_REQUIRED',
      `Outflow exceeds RAPBM budget line limit (planned: ${centsToNumber(budgetCheck.plannedAmountCents ?? 0n)}, realized: ${centsToNumber(budgetCheck.realizedBeforeCents)}, projected: ${centsToNumber(budgetCheck.projectedAmountCents)}, overage: ${centsToNumber(budgetCheck.overageCents)}). Confirm with confirmOverBudget: true to proceed.`,
    )
  }
}

export function buildOverBudgetAuditMetadata(
  budgetCheck: BudgetCheckResult | null,
): Record<string, unknown> {
  if (!budgetCheck?.exceeded) {
    return {}
  }
  return {
    budgetPlanId: budgetCheck.budgetPlanId,
    budgetLineId: budgetCheck.budgetLineId,
    plannedAmount: centsToNumber(budgetCheck.plannedAmountCents ?? 0n),
    realizedBefore: centsToNumber(budgetCheck.realizedBeforeCents),
    projectedAmount: centsToNumber(budgetCheck.projectedAmountCents),
    overageAmount: centsToNumber(budgetCheck.overageCents),
  }
}
