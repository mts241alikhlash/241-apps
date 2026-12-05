import { BadRequestException } from '@nestjs/common'
import {
  assertPositiveCents,
  centsToDecimalString,
  centsToNumber,
  parseRupiahToCents,
  roundHalfUpRupiah,
  sumCents,
} from './money.policy.js'

describe('money.policy', () => {
  it('parses and formats large Rupiah amounts up to 999_999_999_999.00 without IEEE-754 loss', () => {
    const fromString = parseRupiahToCents('999999999999.00')
    const fromNumber = parseRupiahToCents(999_999_999_999.0)

    expect(fromString).toBe(99_999_999_999_900n)
    expect(fromNumber).toBe(99_999_999_999_900n)
    expect(centsToDecimalString(fromString)).toBe('999999999999.00')
    expect(centsToNumber(fromString)).toBe(999_999_999_999)
  })

  it('avoids floating-point drift on decimal sums', () => {
    const a = parseRupiahToCents('0.10')
    const b = parseRupiahToCents('0.20')
    const total = sumCents([a, b])

    expect(total).toBe(30n)
    expect(centsToDecimalString(total)).toBe('0.30')
    expect(centsToNumber(total)).toBe(0.3)
  })

  it('rounds using HALF_UP_RUPIAH', () => {
    expect(roundHalfUpRupiah(100.5)).toBe(101n)
    expect(roundHalfUpRupiah(100.4)).toBe(100n)
    expect(roundHalfUpRupiah('100.50')).toBe(101n)
    expect(roundHalfUpRupiah('100.4999')).toBe(100n)
    expect(roundHalfUpRupiah('999999999999.5')).toBe(1_000_000_000_000n)
    expect(roundHalfUpRupiah(-100.5)).toBe(-101n)
    expect(roundHalfUpRupiah(-100.4)).toBe(-100n)
  })

  it('rejects fractional cents beyond 2 decimal places', () => {
    expect(() => parseRupiahToCents(100.123)).toThrow(BadRequestException)
    expect(() => parseRupiahToCents('100.123')).toThrow(BadRequestException)
    expect(() => parseRupiahToCents('not-a-number')).toThrow(
      BadRequestException,
    )
    expect(() => parseRupiahToCents(Number.NaN)).toThrow(BadRequestException)
  })

  it('formats negative and single-digit cent values accurately', () => {
    expect(centsToDecimalString(5n)).toBe('0.05')
    expect(centsToDecimalString(-1050n)).toBe('-10.50')
    expect(centsToDecimalString(0n)).toBe('0.00')
  })

  it('rejects zero or negative cents when assertPositiveCents is called', () => {
    expect(() => assertPositiveCents(0n, 'amount')).toThrow(BadRequestException)
    expect(() => assertPositiveCents(-100n, 'amount')).toThrow(
      BadRequestException,
    )
    expect(() => assertPositiveCents(1n, 'amount')).not.toThrow()
  })
})
