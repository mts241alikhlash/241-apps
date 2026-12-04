import { BadRequestException } from '@nestjs/common'
import { parseAccountingDate } from './accounting-date.policy.js'

describe('accounting-date.policy', () => {
  it('parses YYYY-MM-DD as UTC midnight calendar date', () => {
    const parsed = parseAccountingDate('2026-12-04', 'Asia/Jakarta')
    expect(parsed.toISOString()).toBe('2026-12-04T00:00:00.000Z')
  })

  it('converts UTC late-evening instant into next-day Asia/Jakarta date', () => {
    const parsed = parseAccountingDate(
      '2026-12-04T17:30:00.000Z',
      'Asia/Jakarta',
    )
    expect(parsed.toISOString()).toBe('2026-12-05T00:00:00.000Z')
  })

  it('rejects impossible calendar dates and malformed strings with 400', () => {
    expect(() => parseAccountingDate('2026-02-30', 'Asia/Jakarta')).toThrow(
      BadRequestException,
    )
    expect(() => parseAccountingDate('not-a-date', 'Asia/Jakarta')).toThrow(
      BadRequestException,
    )
  })
})
