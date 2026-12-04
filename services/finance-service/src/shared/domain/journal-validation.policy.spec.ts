import { BadRequestException } from '@nestjs/common'
import { ApiBadRequestException } from '../../core/filters/api-exception.js'
import {
  type JournalAccountRule,
  validateJournalLines,
} from './journal-validation.policy.js'

const CASH_ACC = '11111111-1111-4111-8111-111111111101'
const REV_ACC = '11111111-1111-4111-8111-111111114101'
const HEADER_ACC = '11111111-1111-4111-8111-111111111100'
const INACTIVE_ACC = '11111111-1111-4111-8111-111111115109'
const FUND_SPP = '22222222-2222-4222-8222-222222222201'

const accounts = new Map<string, JournalAccountRule>([
  [
    CASH_ACC,
    { id: CASH_ACC, isPosting: true, isActive: true, isCashAccountCoa: true },
  ],
  [
    REV_ACC,
    { id: REV_ACC, isPosting: true, isActive: true, isCashAccountCoa: false },
  ],
  [
    HEADER_ACC,
    {
      id: HEADER_ACC,
      isPosting: false,
      isActive: true,
      isCashAccountCoa: false,
    },
  ],
  [
    INACTIVE_ACC,
    {
      id: INACTIVE_ACC,
      isPosting: true,
      isActive: false,
      isCashAccountCoa: false,
    },
  ],
])

describe('journal-validation.policy', () => {
  it('accepts balanced posting lines with fundId on cash COA lines', () => {
    const totals = validateJournalLines(
      [
        {
          accountId: CASH_ACC,
          fundId: FUND_SPP,
          debitCents: 50_000_00n,
          creditCents: 0n,
        },
        {
          accountId: REV_ACC,
          fundId: FUND_SPP,
          debitCents: 0n,
          creditCents: 50_000_00n,
        },
      ],
      accounts,
    )

    expect(totals).toEqual({
      totalDebitCents: 50_000_00n,
      totalCreditCents: 50_000_00n,
    })
  })

  it('rejects entries with fewer than 2 lines', () => {
    expect(() =>
      validateJournalLines(
        [
          {
            accountId: CASH_ACC,
            fundId: FUND_SPP,
            debitCents: 100_00n,
            creditCents: 0n,
          },
        ],
        accounts,
      ),
    ).toThrow(ApiBadRequestException)
  })

  it('rejects a line where both debit and credit are greater than zero', () => {
    expect(() =>
      validateJournalLines(
        [
          {
            accountId: CASH_ACC,
            fundId: FUND_SPP,
            debitCents: 100_00n,
            creditCents: 100_00n,
          },
          {
            accountId: REV_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 0n,
          },
        ],
        accounts,
      ),
    ).toThrow(BadRequestException)
  })

  it('rejects a line where both debit and credit are zero', () => {
    expect(() =>
      validateJournalLines(
        [
          {
            accountId: CASH_ACC,
            fundId: FUND_SPP,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 100_00n,
          },
          {
            accountId: REV_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 0n,
          },
        ],
        accounts,
      ),
    ).toThrow(BadRequestException)
  })

  it('rejects an entry unbalanced by 1 cent with UNBALANCED_JOURNAL', () => {
    let caught: unknown
    try {
      validateJournalLines(
        [
          {
            accountId: CASH_ACC,
            fundId: FUND_SPP,
            debitCents: 100_01n,
            creditCents: 0n,
          },
          {
            accountId: REV_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
        accounts,
      )
    } catch (error) {
      caught = error
    }

    expect(caught).toBeInstanceOf(ApiBadRequestException)
    expect((caught as ApiBadRequestException).code).toBe('UNBALANCED_JOURNAL')
    expect((caught as ApiBadRequestException).getStatus()).toBe(400)
  })

  it('rejects a cash COA line whose fundId is null', () => {
    expect(() =>
      validateJournalLines(
        [
          {
            accountId: CASH_ACC,
            fundId: null,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
        accounts,
      ),
    ).toThrow(BadRequestException)
  })

  it('rejects non-posting and inactive accounts', () => {
    expect(() =>
      validateJournalLines(
        [
          {
            accountId: HEADER_ACC,
            fundId: FUND_SPP,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
        accounts,
      ),
    ).toThrow(BadRequestException)

    expect(() =>
      validateJournalLines(
        [
          {
            accountId: INACTIVE_ACC,
            fundId: FUND_SPP,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: REV_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
        accounts,
      ),
    ).toThrow(BadRequestException)
  })

  it('allows inactive accounts when allowInactiveOrDeleted is true while keeping balance and cash fundId rules', () => {
    expect(
      validateJournalLines(
        [
          {
            accountId: INACTIVE_ACC,
            fundId: FUND_SPP,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_ACC,
            fundId: FUND_SPP,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
        accounts,
        { allowInactiveOrDeleted: true },
      ),
    ).toEqual({
      totalDebitCents: 100_00n,
      totalCreditCents: 100_00n,
    })

    expect(() =>
      validateJournalLines(
        [
          {
            accountId: INACTIVE_ACC,
            fundId: FUND_SPP,
            debitCents: 100_00n,
            creditCents: 0n,
          },
          {
            accountId: CASH_ACC,
            fundId: null,
            debitCents: 0n,
            creditCents: 100_00n,
          },
        ],
        accounts,
        { allowInactiveOrDeleted: true },
      ),
    ).toThrow(BadRequestException)
  })
})
