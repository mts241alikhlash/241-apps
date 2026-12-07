import {
  formatLetterNumber,
  resolveLetterYear,
  toRomanMonth,
} from './letter-number.policy.js'

describe('letter-number.policy', () => {
  it('formats standard outgoing letter numbers using Asia/Jakarta Roman month and year', () => {
    expect(
      formatLetterNumber({
        pattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
        sequenceNumber: 21,
        padding: 3,
        institutionCode: 'PPI-MTs',
        categoryCode: 'STug',
        letterDate: new Date('2026-11-11T00:00:00Z'),
      }),
    ).toBe('021/PPI-MTs/STug/XI/2026')
  })

  it('resolves letter year in Asia/Jakarta across UTC year boundary', () => {
    expect(
      resolveLetterYear(new Date('2025-12-31T18:00:00Z'), 'Asia/Jakarta'),
    ).toBe(2026)
    expect(
      resolveLetterYear(new Date('2025-12-31T16:59:59Z'), 'Asia/Jakarta'),
    ).toBe(2025)
  })

  it('formats January WIB boundary instants as Roman month I of the WIB year', () => {
    expect(
      formatLetterNumber({
        pattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
        sequenceNumber: 1234,
        padding: 3,
        institutionCode: 'PPI-MTs',
        categoryCode: 'SKep',
        letterDate: new Date('2025-12-31T18:00:00Z'),
      }),
    ).toBe('1234/PPI-MTs/SKep/I/2026')
  })

  it('supports numeric month placeholder alongside Roman numerals', () => {
    expect(
      formatLetterNumber({
        pattern: '{year}-{month}-{seq}/{code}',
        sequenceNumber: 7,
        padding: 4,
        institutionCode: 'PPI-MTs',
        categoryCode: 'SPem',
        letterDate: new Date('2026-02-05T00:00:00Z'),
      }),
    ).toBe('2026-02-0007/SPem')
  })

  it('maps months 1 through 12 to Roman numerals and rejects out-of-range months', () => {
    expect(toRomanMonth(1)).toBe('I')
    expect(toRomanMonth(4)).toBe('IV')
    expect(toRomanMonth(9)).toBe('IX')
    expect(toRomanMonth(12)).toBe('XII')
    expect(() => toRomanMonth(0)).toThrow(RangeError)
    expect(() => toRomanMonth(13)).toThrow(RangeError)
  })
})
