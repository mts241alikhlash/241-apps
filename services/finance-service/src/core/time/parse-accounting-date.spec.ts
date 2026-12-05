import { BadRequestException } from '@nestjs/common'
import { parseAccountingDate } from './parse-accounting-date.js'

describe('parseAccountingDate', () => {
  it('parses YYYY-MM-DD as UTC midnight calendar date', () => {
    const parsed = parseAccountingDate('2026-12-04', 'Asia/Jakarta')
    expect(parsed.toISOString()).toBe('2026-12-04T00:00:00.000Z')
  })

  it('converts explicit-offset ISO instants into Asia/Jakarta calendar date', () => {
    expect(
      parseAccountingDate(
        '2026-12-04T17:30:00.000Z',
        'Asia/Jakarta',
      ).toISOString(),
    ).toBe('2026-12-05T00:00:00.000Z')
    expect(
      parseAccountingDate(
        '2026-12-05T00:30:00+07:00',
        'Asia/Jakarta',
      ).toISOString(),
    ).toBe('2026-12-05T00:00:00.000Z')
  })

  it('rejects offset-less timestamps, invalid calendar dates, and malformed strings with 400', () => {
    expect(() =>
      parseAccountingDate('2026-12-04T17:30:00', 'Asia/Jakarta'),
    ).toThrow(BadRequestException)
    expect(() =>
      parseAccountingDate('2026-02-30T10:00:00Z', 'Asia/Jakarta'),
    ).toThrow(BadRequestException)
    expect(() => parseAccountingDate('2026-02-30', 'Asia/Jakarta')).toThrow(
      BadRequestException,
    )
    expect(() => parseAccountingDate('not-a-date', 'Asia/Jakarta')).toThrow(
      BadRequestException,
    )
  })
})
