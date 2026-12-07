import { describe, expect, it } from 'vitest'
import {
  formatGregorianDate,
  formatHijriDate,
  HIJRI_MONTHS,
  tryFormatHijriDate,
} from './hijriDate'

describe('hijriDate', () => {
  it('defines all 12 Indonesian Hijri month names matching backend policy', () => {
    expect(HIJRI_MONTHS).toHaveLength(12)
    expect(HIJRI_MONTHS[0]).toBe('Muharram')
    expect(HIJRI_MONTHS[8]).toBe('Ramadhan')
    expect(HIJRI_MONTHS[11]).toBe('Dzulhijjah')
  })

  it('formats Date and ISO/YYYY-MM-DD strings identically to correspondence-service policy', () => {
    expect(formatHijriDate(new Date('2026-11-19T00:00:00Z'))).toBe(
      '9 Jumadil Akhir 1448 H',
    )
    expect(formatHijriDate('2026-11-19T00:00:00.000Z')).toBe(
      '9 Jumadil Akhir 1448 H',
    )
    expect(formatHijriDate('2026-11-19')).toBe('9 Jumadil Akhir 1448 H')
  })

  it('throws on invalid dates in formatHijriDate and returns empty string in tryFormatHijriDate', () => {
    expect(() => formatHijriDate('invalid-date')).toThrow(RangeError)
    expect(tryFormatHijriDate('invalid-date')).toBe('')
    expect(tryFormatHijriDate('')).toBe('')
    expect(tryFormatHijriDate('2026-11-19')).toBe('9 Jumadil Akhir 1448 H')
  })

  it('formats Gregorian date in Indonesian month format', () => {
    expect(formatGregorianDate('2026-12-07')).toBe('7 Desember 2026')
    expect(formatGregorianDate('2026-11-19T00:00:00.000Z')).toBe(
      '19 November 2026',
    )
  })
})
