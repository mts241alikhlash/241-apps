import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../entities/savings.entity.js'
import {
  assertSavingsTxVoidable,
  buildSavingsDepositJournalLines,
  buildSavingsWithdrawalJournalLines,
  computeSavingsRunningBalances,
  validateSavingsDepositContext,
  validateSavingsWithdrawalContext,
} from './savings.policy.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const ACTIVE_CASH_ACCOUNT: CashAccount = {
  id: 'cash-1',
  code: 'KAS_TUNAI',
  name: 'Kas Tunai',
  type: 'CASH',
  bankName: null,
  accountNumber: null,
  accountHolder: null,
  coaAccountId: 'coa-1101',
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const SAVINGS_FUND: Fund = {
  id: 'fund-tabungan',
  code: 'TABUNGAN',
  name: 'Tabungan Santri',
  restriction: 'RESTRICTED',
  kind: 'SAVINGS',
  description: null,
  isSystem: true,
  isActive: true,
  sortOrder: 4,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const LIABILITY_2101: Account = {
  id: 'coa-2101',
  code: '2101',
  name: 'Utang Titipan Tabungan Santri',
  type: 'LIABILITY',
  normalBalance: 'CREDIT',
  restriction: null,
  parentId: null,
  isPosting: true,
  isSystem: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const SAVINGS_ACCOUNT: StudentSavingsAccountRecord = {
  id: 'sav-acc-1',
  userId: 'user-1',
  currentBalanceCents: 100_000_00n,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
}

function makeTx(
  overrides?: Partial<StudentSavingsTransactionRecord>,
): StudentSavingsTransactionRecord {
  return {
    id: 'tx-1',
    slipNumber: 'TAB-202612-0001',
    savingsAccountId: 'sav-acc-1',
    transactionDate: NOW,
    type: 'DEPOSIT',
    cashAccountId: 'cash-1',
    amountCents: 100_000_00n,
    balanceAfterCents: 100_000_00n,
    note: null,
    status: 'POSTED',
    voidReason: null,
    processedBy: 'actor-1',
    journalEntryId: 'j-1',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('savings.policy', () => {
  it('validates deposit context and rejects missing/inactive cash account, fund, or savings account', () => {
    expect(() =>
      validateSavingsDepositContext({
        account: SAVINGS_ACCOUNT,
        cashAccount: ACTIVE_CASH_ACCOUNT,
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 50_000_00n,
      }),
    ).not.toThrow()

    expect(() =>
      validateSavingsDepositContext({
        account: { ...SAVINGS_ACCOUNT, isActive: false },
        cashAccount: ACTIVE_CASH_ACCOUNT,
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 50_000_00n,
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateSavingsDepositContext({
        account: SAVINGS_ACCOUNT,
        cashAccount: null,
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 50_000_00n,
      }),
    ).toThrow(NotFoundException)

    expect(() =>
      validateSavingsDepositContext({
        account: SAVINGS_ACCOUNT,
        cashAccount: { ...ACTIVE_CASH_ACCOUNT, isActive: false },
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 50_000_00n,
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateSavingsDepositContext({
        account: SAVINGS_ACCOUNT,
        cashAccount: ACTIVE_CASH_ACCOUNT,
        savingsFund: { ...SAVINGS_FUND, kind: 'OPERATIONAL' },
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 50_000_00n,
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateSavingsDepositContext({
        account: SAVINGS_ACCOUNT,
        cashAccount: ACTIVE_CASH_ACCOUNT,
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: null,
        amountCents: 50_000_00n,
      }),
    ).toThrow(NotFoundException)
  })

  it('validates withdrawal context and rejects missing account (404) or insufficient savings balance (409 INSUFFICIENT_SAVINGS_BALANCE)', () => {
    expect(() =>
      validateSavingsWithdrawalContext({
        account: null,
        cashAccount: ACTIVE_CASH_ACCOUNT,
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 50_000_00n,
      }),
    ).toThrow(NotFoundException)

    expect(() =>
      validateSavingsWithdrawalContext({
        account: SAVINGS_ACCOUNT,
        cashAccount: ACTIVE_CASH_ACCOUNT,
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 150_000_00n,
      }),
    ).toThrow(
      expect.objectContaining({
        code: 'INSUFFICIENT_SAVINGS_BALANCE',
      }),
    )

    expect(() =>
      validateSavingsWithdrawalContext({
        account: SAVINGS_ACCOUNT,
        cashAccount: ACTIVE_CASH_ACCOUNT,
        savingsFund: SAVINGS_FUND,
        savingsLiabilityAccount: LIABILITY_2101,
        amountCents: 100_000_00n,
      }),
    ).not.toThrow()
  })

  it('guards voidability: rejects already VOIDED (SAVINGS_TX_ALREADY_VOIDED) and deposit void driving balance < 0 (INSUFFICIENT_SAVINGS_BALANCE)', () => {
    expect(() =>
      assertSavingsTxVoidable(makeTx({ status: 'VOIDED' }), SAVINGS_ACCOUNT),
    ).toThrow(expect.objectContaining({ code: 'SAVINGS_TX_ALREADY_VOIDED' }))

    expect(() =>
      assertSavingsTxVoidable(
        makeTx({ type: 'DEPOSIT', amountCents: 100_000_00n }),
        { ...SAVINGS_ACCOUNT, currentBalanceCents: 30_000_00n },
      ),
    ).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_SAVINGS_BALANCE' }))

    expect(() =>
      assertSavingsTxVoidable(
        makeTx({ type: 'OPENING_BALANCE', amountCents: 100_000_00n }),
        { ...SAVINGS_ACCOUNT, currentBalanceCents: 30_000_00n },
      ),
    ).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_SAVINGS_BALANCE' }))

    expect(() =>
      assertSavingsTxVoidable(
        makeTx({ type: 'WITHDRAWAL', amountCents: 70_000_00n }),
        { ...SAVINGS_ACCOUNT, currentBalanceCents: 30_000_00n },
      ),
    ).not.toThrow()
  })

  it('builds balanced deposit and withdrawal journal lines tagged with TABUNGAN fund', () => {
    const depLines = buildSavingsDepositJournalLines({
      cashCoaAccountId: 'coa-1101',
      savingsLiabilityCoaId: 'coa-2101',
      savingsFundId: 'fund-tabungan',
      amountCents: 100_000_00n,
      memo: 'Setoran',
    })
    expect(depLines).toEqual([
      {
        accountId: 'coa-1101',
        fundId: 'fund-tabungan',
        categoryId: null,
        debitCents: 100_000_00n,
        creditCents: 0n,
        memo: 'Setoran',
      },
      {
        accountId: 'coa-2101',
        fundId: 'fund-tabungan',
        categoryId: null,
        debitCents: 0n,
        creditCents: 100_000_00n,
        memo: 'Setoran',
      },
    ])

    const wdrLines = buildSavingsWithdrawalJournalLines({
      cashCoaAccountId: 'coa-1101',
      savingsLiabilityCoaId: 'coa-2101',
      savingsFundId: 'fund-tabungan',
      amountCents: 40_000_00n,
      memo: 'Penarikan',
    })
    expect(wdrLines).toEqual([
      {
        accountId: 'coa-2101',
        fundId: 'fund-tabungan',
        categoryId: null,
        debitCents: 40_000_00n,
        creditCents: 0n,
        memo: 'Penarikan',
      },
      {
        accountId: 'coa-1101',
        fundId: 'fund-tabungan',
        categoryId: null,
        debitCents: 0n,
        creditCents: 40_000_00n,
        memo: 'Penarikan',
      },
    ])
  })

  it('recomputes running balances across POSTED transactions', () => {
    const result = computeSavingsRunningBalances([
      {
        id: 't1',
        type: 'OPENING_BALANCE',
        amountCents: 100_000_00n,
        balanceAfterCents: 100_000_00n,
      },
      {
        id: 't2',
        type: 'DEPOSIT',
        amountCents: 50_000_00n,
        balanceAfterCents: 150_000_00n,
      },
      {
        id: 't3',
        type: 'WITHDRAWAL',
        amountCents: 20_000_00n,
        balanceAfterCents: 90_000_00n,
      },
    ])

    expect(result.finalBalanceCents).toBe(130_000_00n)
    expect(result.changedUpdates).toEqual([
      { id: 't3', balanceAfterCents: 130_000_00n },
    ])
  })

  it('throws 409 INSUFFICIENT_SAVINGS_BALANCE when out-of-order deposit void drives an intermediate running balance negative', () => {
    expect(() =>
      computeSavingsRunningBalances([
        {
          id: 'day2-wdr',
          type: 'WITHDRAWAL',
          amountCents: 70_000_00n,
          balanceAfterCents: 30_000_00n,
        },
        {
          id: 'day3-dep',
          type: 'DEPOSIT',
          amountCents: 100_000_00n,
          balanceAfterCents: 130_000_00n,
        },
      ]),
    ).toThrow(
      expect.objectContaining({
        status: 409,
        code: 'INSUFFICIENT_SAVINGS_BALANCE',
      }),
    )
  })
})
