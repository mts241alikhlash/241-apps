import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type { TransferStatus } from '../../../shared/domain/enums.js'
import { assertPositiveCents } from '../../../shared/domain/money.policy.js'

export function validateTransferBasics(input: {
  leftId: string
  rightId: string
  sameIdMessage: string
  amountCents: bigint
  description: string
}): string {
  if (input.leftId === input.rightId) {
    throw new BadRequestException(input.sameIdMessage)
  }
  assertPositiveCents(input.amountCents, 'amount')
  const description = input.description.trim()
  if (description.length === 0) {
    throw new BadRequestException('Transfer description is required')
  }
  return description
}

export function assertActiveCashAccount(
  cashAccount: CashAccount | null,
  label: string,
): CashAccount {
  if (!cashAccount) {
    throw new NotFoundException(`${label} not found`)
  }
  if (!cashAccount.isActive) {
    throw new BadRequestException(`${label} is inactive`)
  }
  return cashAccount
}

export function assertActiveFund(fund: Fund | null, label: string): Fund {
  if (!fund) {
    throw new NotFoundException(`${label} not found`)
  }
  if (!fund.isActive) {
    throw new BadRequestException(`${label} is inactive`)
  }
  return fund
}

export function assertOperationalFundsForTransfer(
  fromFund: Fund | null,
  toFund: Fund | null,
): { fromFund: Fund; toFund: Fund } {
  if (!fromFund) {
    throw new NotFoundException('Source fund not found')
  }
  if (!toFund) {
    throw new NotFoundException('Destination fund not found')
  }
  if (fromFund.kind === 'SAVINGS' || toFund.kind === 'SAVINGS') {
    throw new ApiConflictException(
      'SAVINGS_TRANSFER_FORBIDDEN',
      'Fund transfers cannot involve a SAVINGS fund',
    )
  }
  if (!fromFund.isActive) {
    throw new BadRequestException('Source fund is inactive')
  }
  if (!toFund.isActive) {
    throw new BadRequestException('Destination fund is inactive')
  }
  return { fromFund, toFund }
}

export function assertPostedTransferVoidable(
  status: TransferStatus,
  journalEntryId: string | null,
): string {
  if (status !== 'POSTED' || !journalEntryId) {
    throw new ConflictException('Only POSTED transfers can be voided')
  }
  return journalEntryId
}

export function buildCashTransferJournalLines(input: {
  fromCashCoaId: string
  toCashCoaId: string
  fundId: string
  amountCents: bigint
  description: string
}): PostJournalLineInput[] {
  return [
    {
      accountId: input.toCashCoaId,
      fundId: input.fundId,
      debitCents: input.amountCents,
      creditCents: 0n,
      memo: input.description,
    },
    {
      accountId: input.fromCashCoaId,
      fundId: input.fundId,
      debitCents: 0n,
      creditCents: input.amountCents,
      memo: input.description,
    },
  ]
}

export function buildFundTransferJournalLines(input: {
  cashCoaId: string
  fromFund: Fund
  toFund: Fund
  amountCents: bigint
  description: string
  unrestrictedAccount: Account | null
  restrictedAccount: Account | null
}): PostJournalLineInput[] {
  const lines: PostJournalLineInput[] = [
    {
      accountId: input.cashCoaId,
      fundId: input.toFund.id,
      debitCents: input.amountCents,
      creditCents: 0n,
      memo: input.description,
    },
    {
      accountId: input.cashCoaId,
      fundId: input.fromFund.id,
      debitCents: 0n,
      creditCents: input.amountCents,
      memo: input.description,
    },
  ]

  if (input.fromFund.restriction !== input.toFund.restriction) {
    const unrestricted = assertUsableEquityAccount(
      input.unrestrictedAccount,
      '3101',
    )
    const restricted = assertUsableEquityAccount(
      input.restrictedAccount,
      '3201',
    )
    const fromEquity =
      input.fromFund.restriction === 'UNRESTRICTED' ? unrestricted : restricted
    const toEquity =
      input.toFund.restriction === 'UNRESTRICTED' ? unrestricted : restricted

    lines.push(
      {
        accountId: fromEquity.id,
        fundId: input.fromFund.id,
        debitCents: input.amountCents,
        creditCents: 0n,
        memo: input.description,
      },
      {
        accountId: toEquity.id,
        fundId: input.toFund.id,
        debitCents: 0n,
        creditCents: input.amountCents,
        memo: input.description,
      },
    )
  }

  return lines
}

function assertUsableEquityAccount(
  account: Account | null,
  code: string,
): Account {
  if (!account) {
    throw new NotFoundException(`System net asset account ${code} is missing`)
  }
  if (!account.isActive || !account.isPosting) {
    throw new BadRequestException(
      `System net asset account ${code} must be active and posting`,
    )
  }
  return account
}
