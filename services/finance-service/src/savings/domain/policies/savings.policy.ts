import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type { SavingsTxType } from '../../../shared/domain/enums.js'
import { assertPositiveCents } from '../../../shared/domain/money.policy.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../entities/savings.entity.js'

export interface SavingsContextValidationInput {
  account: StudentSavingsAccountRecord | null
  cashAccount: CashAccount | null
  savingsFund: Fund | null
  savingsLiabilityAccount: Account | null
  amountCents: bigint
}

export interface ValidatedSavingsRefs {
  account: StudentSavingsAccountRecord
  cashAccount: CashAccount
  savingsFund: Fund
  savingsLiabilityAccount: Account
}

function validateCommonSavingsRefs(
  input: SavingsContextValidationInput,
): ValidatedSavingsRefs {
  assertPositiveCents(input.amountCents, 'amount')

  if (!input.account) {
    throw new NotFoundException('Student savings account not found')
  }
  if (!input.account.isActive) {
    throw new BadRequestException('Student savings account is inactive')
  }
  if (!input.cashAccount) {
    throw new NotFoundException('Cash account not found')
  }
  if (!input.cashAccount.isActive) {
    throw new BadRequestException('Cash account is inactive')
  }
  if (!input.savingsFund) {
    throw new NotFoundException('System savings fund TABUNGAN is missing')
  }
  if (input.savingsFund.kind !== 'SAVINGS') {
    throw new BadRequestException('Savings fund must have kind SAVINGS')
  }
  if (!input.savingsFund.isActive) {
    throw new BadRequestException('Savings fund is inactive')
  }
  if (!input.savingsLiabilityAccount) {
    throw new NotFoundException(
      'System savings liability account 2101 is missing',
    )
  }
  if (
    !input.savingsLiabilityAccount.isActive ||
    !input.savingsLiabilityAccount.isPosting
  ) {
    throw new BadRequestException(
      'Savings liability account 2101 must be an active posting account',
    )
  }

  return {
    account: input.account,
    cashAccount: input.cashAccount,
    savingsFund: input.savingsFund,
    savingsLiabilityAccount: input.savingsLiabilityAccount,
  }
}

export function validateSavingsDepositContext(
  input: SavingsContextValidationInput,
): ValidatedSavingsRefs {
  return validateCommonSavingsRefs(input)
}

export function validateSavingsWithdrawalContext(
  input: SavingsContextValidationInput,
): ValidatedSavingsRefs {
  const refs = validateCommonSavingsRefs(input)
  if (refs.account.currentBalanceCents < input.amountCents) {
    throw new ApiConflictException(
      'INSUFFICIENT_SAVINGS_BALANCE',
      'Insufficient student savings balance',
    )
  }
  return refs
}

export function assertSavingsTxVoidable(
  tx: StudentSavingsTransactionRecord,
  account: StudentSavingsAccountRecord,
): void {
  if (tx.status === 'VOIDED') {
    throw new ApiConflictException(
      'SAVINGS_TX_ALREADY_VOIDED',
      'Savings transaction is already voided',
    )
  }
  if (tx.type === 'DEPOSIT' || tx.type === 'OPENING_BALANCE') {
    if (account.currentBalanceCents - tx.amountCents < 0n) {
      throw new ApiConflictException(
        'INSUFFICIENT_SAVINGS_BALANCE',
        'Cannot void deposit: resulting student savings balance would be negative',
      )
    }
  }
}

export function buildSavingsDepositJournalLines(input: {
  cashCoaAccountId: string
  savingsLiabilityCoaId: string
  savingsFundId: string
  amountCents: bigint
  memo: string
}): PostJournalLineInput[] {
  return [
    {
      accountId: input.cashCoaAccountId,
      fundId: input.savingsFundId,
      categoryId: null,
      debitCents: input.amountCents,
      creditCents: 0n,
      memo: input.memo,
    },
    {
      accountId: input.savingsLiabilityCoaId,
      fundId: input.savingsFundId,
      categoryId: null,
      debitCents: 0n,
      creditCents: input.amountCents,
      memo: input.memo,
    },
  ]
}

export function buildSavingsWithdrawalJournalLines(input: {
  cashCoaAccountId: string
  savingsLiabilityCoaId: string
  savingsFundId: string
  amountCents: bigint
  memo: string
}): PostJournalLineInput[] {
  return [
    {
      accountId: input.savingsLiabilityCoaId,
      fundId: input.savingsFundId,
      categoryId: null,
      debitCents: input.amountCents,
      creditCents: 0n,
      memo: input.memo,
    },
    {
      accountId: input.cashCoaAccountId,
      fundId: input.savingsFundId,
      categoryId: null,
      debitCents: 0n,
      creditCents: input.amountCents,
      memo: input.memo,
    },
  ]
}

export interface SavingsPostedTxForRunningBalance {
  id: string
  type: SavingsTxType
  amountCents: bigint
  balanceAfterCents: bigint
}

export function computeSavingsRunningBalances(
  postedTransactions: readonly SavingsPostedTxForRunningBalance[],
): {
  changedUpdates: { id: string; balanceAfterCents: bigint }[]
  finalBalanceCents: bigint
} {
  let running = 0n
  const changedUpdates: { id: string; balanceAfterCents: bigint }[] = []

  for (const tx of postedTransactions) {
    running += tx.type === 'WITHDRAWAL' ? -tx.amountCents : tx.amountCents
    if (running < 0n) {
      throw new ApiConflictException(
        'INSUFFICIENT_SAVINGS_BALANCE',
        'Pembatalan transaksi menyebabkan saldo tabungan negatif pada riwayat transaksi berikutnya',
      )
    }
    if (tx.balanceAfterCents !== running) {
      changedUpdates.push({ id: tx.id, balanceAfterCents: running })
    }
  }

  return { changedUpdates, finalBalanceCents: running }
}
