import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import {
  assertApprovableStatus,
  assertEditableStatus,
  assertProofAttachableStatus,
  assertRejectableStatus,
  assertSubmittableStatus,
  assertVoidableStatus,
  buildCashTransactionJournalLines,
  validateCashTransactionRefs,
} from './cash-transaction.policy.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const CASH_ACCOUNT: CashAccount = {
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

const FUND: Fund = {
  id: 'fund-1',
  code: 'SPP',
  name: 'SPP',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 1,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CATEGORY_IN: TransactionCategory = {
  id: 'cat-in',
  fundId: 'fund-1',
  code: 'UANG_SPP',
  name: 'Uang SPP',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: 'coa-4101',
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

describe('cash-transaction.policy', () => {
  it('validates refs, trims description/counterparty, and rejects SAVINGS/inactive/mismatch refs', () => {
    const valid = validateCashTransactionRefs({
      direction: 'INFLOW',
      amountCents: 100_000_00n,
      description: '  Pemasukan SPP  ',
      counterparty: '  ',
      cashAccount: CASH_ACCOUNT,
      fund: FUND,
      category: CATEGORY_IN,
    })
    expect(valid.description).toBe('Pemasukan SPP')
    expect(valid.counterparty).toBeNull()

    expect(() =>
      validateCashTransactionRefs({
        direction: 'INFLOW',
        amountCents: 100_000_00n,
        description: 'Test',
        cashAccount: CASH_ACCOUNT,
        fund: { ...FUND, kind: 'SAVINGS' },
        category: CATEGORY_IN,
      }),
    ).toThrow(ApiConflictException)

    expect(() =>
      validateCashTransactionRefs({
        direction: 'INFLOW',
        amountCents: 100_000_00n,
        description: 'Test',
        cashAccount: { ...CASH_ACCOUNT, isActive: false },
        fund: FUND,
        category: CATEGORY_IN,
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateCashTransactionRefs({
        direction: 'INFLOW',
        amountCents: 100_000_00n,
        description: 'Test',
        cashAccount: CASH_ACCOUNT,
        fund: FUND,
        category: { ...CATEGORY_IN, fundId: 'other-fund' },
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateCashTransactionRefs({
        direction: 'INFLOW',
        amountCents: 100_000_00n,
        description: 'Test',
        cashAccount: CASH_ACCOUNT,
        fund: null,
        category: CATEGORY_IN,
      }),
    ).toThrow(NotFoundException)
  })

  it('builds balanced INFLOW and OUTFLOW journal lines with categoryId on category COA line', () => {
    const inflow = buildCashTransactionJournalLines({
      direction: 'INFLOW',
      cashCoaAccountId: 'coa-1101',
      categoryCoaAccountId: 'coa-4101',
      fundId: 'fund-1',
      categoryId: 'cat-in',
      amountCents: 200_000_00n,
      description: 'Infaq',
      counterparty: 'Donatur',
    })
    expect(inflow).toEqual([
      {
        accountId: 'coa-1101',
        fundId: 'fund-1',
        debitCents: 200_000_00n,
        creditCents: 0n,
        memo: 'Donatur',
      },
      {
        accountId: 'coa-4101',
        fundId: 'fund-1',
        categoryId: 'cat-in',
        debitCents: 0n,
        creditCents: 200_000_00n,
        memo: 'Infaq',
      },
    ])

    const outflow = buildCashTransactionJournalLines({
      direction: 'OUTFLOW',
      cashCoaAccountId: 'coa-1101',
      categoryCoaAccountId: 'coa-5106',
      fundId: 'fund-1',
      categoryId: 'cat-out',
      amountCents: 75_000_00n,
      description: 'Listrik',
      counterparty: null,
    })
    expect(outflow).toEqual([
      {
        accountId: 'coa-5106',
        fundId: 'fund-1',
        categoryId: 'cat-out',
        debitCents: 75_000_00n,
        creditCents: 0n,
        memo: 'Listrik',
      },
      {
        accountId: 'coa-1101',
        fundId: 'fund-1',
        debitCents: 0n,
        creditCents: 75_000_00n,
        memo: 'Listrik',
      },
    ])
  })

  it('enforces state and direction guards across transitions', () => {
    expect(() => assertEditableStatus('DRAFT')).not.toThrow()
    expect(() => assertEditableStatus('REJECTED')).not.toThrow()
    expect(() => assertEditableStatus('APPROVED')).toThrow(ConflictException)

    expect(() => assertSubmittableStatus('OUTFLOW', 'DRAFT')).not.toThrow()
    expect(() => assertSubmittableStatus('INFLOW', 'DRAFT')).toThrow(
      ConflictException,
    )

    expect(() =>
      assertApprovableStatus('OUTFLOW', 'PENDING_APPROVAL'),
    ).not.toThrow()
    expect(() => assertApprovableStatus('INFLOW', 'PENDING_APPROVAL')).toThrow(
      ConflictException,
    )
    expect(() => assertApprovableStatus('OUTFLOW', 'DRAFT')).toThrow(
      ConflictException,
    )

    expect(() => assertRejectableStatus('PENDING_APPROVAL')).not.toThrow()
    expect(() => assertRejectableStatus('APPROVED')).toThrow(ConflictException)

    expect(assertVoidableStatus('APPROVED', 'j-1')).toBe('j-1')
    expect(() => assertVoidableStatus('APPROVED', null)).toThrow(
      ConflictException,
    )

    expect(() => assertProofAttachableStatus('APPROVED')).not.toThrow()
    expect(() => assertProofAttachableStatus('VOIDED')).toThrow(
      ConflictException,
    )
  })
})
