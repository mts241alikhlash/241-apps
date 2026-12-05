import {
  formatWibDate,
  periodOfDate,
  periodOfInstant,
  toWibDate,
} from './date.policy.js'

describe('date.policy', () => {
  it('converts UTC late-evening instant into next-day WIB date and period', () => {
    const instant = new Date('2026-07-31T17:30:00.000Z')

    const wibDate = toWibDate(instant, 'Asia/Jakarta')

    expect(wibDate.toISOString()).toBe('2026-08-01T00:00:00.000Z')
    expect(formatWibDate(wibDate)).toBe('2026-08-01')
    expect(periodOfInstant(instant, 'Asia/Jakarta')).toEqual({
      year: 2026,
      month: 8,
      periodKey: '202608',
    })
    expect(periodOfDate(wibDate)).toEqual({
      year: 2026,
      month: 8,
      periodKey: '202608',
    })
  })

  it('handles New Year boundary across UTC and Asia/Jakarta', () => {
    const instant = new Date('2026-12-31T17:00:00.000Z')

    const wibDate = toWibDate(instant, 'Asia/Jakarta')

    expect(formatWibDate(wibDate)).toBe('2027-01-01')
    expect(periodOfInstant(instant, 'Asia/Jakarta')).toEqual({
      year: 2027,
      month: 1,
      periodKey: '202701',
    })
  })
})
