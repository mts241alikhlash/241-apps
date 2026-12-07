import { HIJRI_MONTHS, formatHijriDate } from './hijri-date.policy.js'

describe('hijri-date.policy', () => {
  it('defines all 12 Indonesian Hijri month names from Muharram to Dzulhijjah', () => {
    expect(HIJRI_MONTHS).toHaveLength(12)
    expect(HIJRI_MONTHS[0]).toBe('Muharram')
    expect(HIJRI_MONTHS[11]).toBe('Dzulhijjah')
  })

  it('formats a Gregorian @db.Date into Indonesian Islamic Umm al-Qura date text', () => {
    const formatted = formatHijriDate(new Date('2026-11-19T00:00:00Z'))
    expect(formatted).toMatch(/^\d{1,2} [A-Za-z' ]+ \d{4} H$/)
    expect(formatted).toBe('9 Jumadil Akhir 1448 H')
  })

  it('throws on invalid dates', () => {
    expect(() => formatHijriDate(new Date('invalid'))).toThrow(RangeError)
  })
})
