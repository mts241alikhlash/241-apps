import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import {
  assertActiveCashAccount,
  assertActiveFund,
  assertOperationalFundsForTransfer,
  assertPostedTransferVoidable,
  buildCashTransferJournalLines,
  buildFundTransferJournalLines,
  validateTransferBasics,
} from './transfer.policy.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const CASH: CashAccount = {
  id: 'cash-1',
  code: 'KAS',
  name: 'Kas',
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

const FUND_UNRESTRICTED: Fund = {
  id: 'fund-spp',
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

const FUND_RESTRICTED: Fund = {
  ...FUND_UNRESTRICTED,
  id: 'fund-ujian',
  code: 'UJIAN',
  name: 'Ujian',
  restriction: 'RESTRICTED',
}

const EQUITY_3101: Account = {
  id: 'coa-3101',
  code: '3101',
  name: 'Aset Neto Tanpa Pembatasan',
  type: 'NET_ASSET',
  normalBalance: 'CREDIT',
  restriction: 'UNRESTRICTED',
  parentId: null,
  isPosting: true,
  isSystem: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const EQUITY_3201: Account = {
  ...EQUITY_3101,
  id: 'coa-3201',
  code: '3201',
  name: 'Aset Neto Dengan Pembatasan',
  restriction: 'RESTRICTED',
}

describe('transfer.policy', () => {
  it('validates distinct endpoints, positive amount, and non-empty description', () => {
    expect(
      validateTransferBasics({
        leftId: 'a',
        rightId: 'b',
        sameIdMessage: 'Same',
        amountCents: 100_00n,
        description: '  Setor  ',
      }),
    ).toBe('Setor')

    expect(() =>
      validateTransferBasics({
        leftId: 'a',
        rightId: 'a',
        sameIdMessage: 'Same',
        amountCents: 100_00n,
        description: 'Setor',
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateTransferBasics({
        leftId: 'a',
        rightId: 'b',
        sameIdMessage: 'Same',
        amountCents: 0n,
        description: 'Setor',
      }),
    ).toThrow(BadRequestException)

    expect(() =>
      validateTransferBasics({
        leftId: 'a',
        rightId: 'b',
        sameIdMessage: 'Same',
        amountCents: 100_00n,
        description: '  ',
      }),
    ).toThrow(BadRequestException)
  })

  it('guards active cash accounts, operational funds, and voidable transfers', () => {
    expect(assertActiveCashAccount(CASH, 'Cash')).toEqual(CASH)
    expect(() => assertActiveCashAccount(null, 'Cash')).toThrow(
      NotFoundException,
    )
    expect(() =>
      assertActiveCashAccount({ ...CASH, isActive: false }, 'Cash'),
    ).toThrow(BadRequestException)

    expect(assertActiveFund(FUND_UNRESTRICTED, 'Fund')).toEqual(
      FUND_UNRESTRICTED,
    )
    expect(() => assertActiveFund(null, 'Fund')).toThrow(NotFoundException)
    expect(() =>
      assertActiveFund({ ...FUND_UNRESTRICTED, isActive: false }, 'Fund'),
    ).toThrow(BadRequestException)

    expect(() =>
      assertOperationalFundsForTransfer(
        { ...FUND_RESTRICTED, kind: 'SAVINGS' },
        FUND_UNRESTRICTED,
      ),
    ).toThrow(ApiConflictException)

    expect(assertPostedTransferVoidable('POSTED', 'j-1')).toBe('j-1')
    expect(() => assertPostedTransferVoidable('VOIDED', 'j-1')).toThrow(
      ConflictException,
    )
  })

  it('builds cash transfer lines and cross-restriction fund transfer lines', () => {
    expect(
      buildCashTransferJournalLines({
        fromCashCoaId: 'coa-1101',
        toCashCoaId: 'coa-1102',
        fundId: 'fund-spp',
        amountCents: 300_000_00n,
        description: 'Setor BSI',
      }),
    ).toEqual([
      {
        accountId: 'coa-1102',
        fundId: 'fund-spp',
        debitCents: 300_000_00n,
        creditCents: 0n,
        memo: 'Setor BSI',
      },
      {
        accountId: 'coa-1101',
        fundId: 'fund-spp',
        debitCents: 0n,
        creditCents: 300_000_00n,
        memo: 'Setor BSI',
      },
    ])

    const sameRestriction = buildFundTransferJournalLines({
      cashCoaId: 'coa-1101',
      fromFund: FUND_RESTRICTED,
      toFund: { ...FUND_RESTRICTED, id: 'fund-ppdb' },
      amountCents: 100_000_00n,
      description: 'Same restriction',
      unrestrictedAccount: null,
      restrictedAccount: null,
    })
    expect(sameRestriction).toHaveLength(2)

    const crossRestriction = buildFundTransferJournalLines({
      cashCoaId: 'coa-1101',
      fromFund: FUND_UNRESTRICTED,
      toFund: FUND_RESTRICTED,
      amountCents: 100_000_00n,
      description: 'Cross restriction',
      unrestrictedAccount: EQUITY_3101,
      restrictedAccount: EQUITY_3201,
    })
    expect(crossRestriction).toHaveLength(4)
    expect(crossRestriction[2]).toMatchObject({
      accountId: 'coa-3101',
      fundId: 'fund-spp',
      debitCents: 100_000_00n,
      creditCents: 0n,
    })
    expect(crossRestriction[3]).toMatchObject({
      accountId: 'coa-3201',
      fundId: 'fund-ujian',
      debitCents: 0n,
      creditCents: 100_000_00n,
    })

    expect(() =>
      buildFundTransferJournalLines({
        cashCoaId: 'coa-1101',
        fromFund: FUND_UNRESTRICTED,
        toFund: FUND_RESTRICTED,
        amountCents: 100_000_00n,
        description: 'Missing 3101',
        unrestrictedAccount: null,
        restrictedAccount: EQUITY_3201,
      }),
    ).toThrow(NotFoundException)
  })
})
