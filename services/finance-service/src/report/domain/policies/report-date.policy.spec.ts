import { BadRequestException } from '@nestjs/common'
import { resolveAsOfDate, resolveDateRange } from './report-date.policy.js'

describe('report-date.policy', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('derives default WIB month start and today when dates are omitted', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-30T18:00:00.000Z'))

    const range = resolveDateRange({ timeZone: 'Asia/Jakarta' })
    expect(range.fromDate.toISOString()).toBe('2026-12-01T00:00:00.000Z')
    expect(range.toDate.toISOString()).toBe('2026-12-01T00:00:00.000Z')

    const asOf = resolveAsOfDate({ timeZone: 'Asia/Jakarta' })
    expect(asOf.toISOString()).toBe('2026-12-01T00:00:00.000Z')
  })

  it('derives first day of toDate month when only fromDate is omitted', () => {
    const range = resolveDateRange({
      toDate: new Date('2026-12-18T00:00:00.000Z'),
      timeZone: 'Asia/Jakarta',
    })
    expect(range.fromDate.toISOString()).toBe('2026-12-01T00:00:00.000Z')
    expect(range.toDate.toISOString()).toBe('2026-12-18T00:00:00.000Z')
  })

  it('throws BadRequestException when fromDate is after toDate', () => {
    expect(() =>
      resolveDateRange({
        fromDate: new Date('2026-12-31T00:00:00.000Z'),
        toDate: new Date('2026-12-01T00:00:00.000Z'),
        timeZone: 'Asia/Jakarta',
      }),
    ).toThrow(BadRequestException)
  })
})
