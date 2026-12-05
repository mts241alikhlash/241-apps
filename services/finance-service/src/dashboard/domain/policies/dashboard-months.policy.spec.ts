import {
  buildMonthlySeries,
  buildMonthWindow,
} from './dashboard-months.policy.js'

describe('dashboard-months.policy', () => {
  it('builds a trailing month window crossing year boundaries', () => {
    expect(buildMonthWindow(2026, 2, 4)).toEqual([
      { year: 2025, monthNumber: 11, month: '2025-11' },
      { year: 2025, monthNumber: 12, month: '2025-12' },
      { year: 2026, monthNumber: 1, month: '2026-01' },
      { year: 2026, monthNumber: 2, month: '2026-02' },
    ])
  })

  it('zero-fills missing months and computes net cents per month', () => {
    const window = buildMonthWindow(2026, 12, 3)
    const series = buildMonthlySeries(window, [
      { month: '2026-10', inflowCents: 500_000_00n, outflowCents: 150_000_00n },
      { month: '2026-12', inflowCents: 200_000_00n, outflowCents: 300_000_00n },
    ])

    expect(series).toEqual([
      {
        month: '2026-10',
        year: 2026,
        monthNumber: 10,
        inflowCents: 500_000_00n,
        outflowCents: 150_000_00n,
        netCents: 350_000_00n,
      },
      {
        month: '2026-11',
        year: 2026,
        monthNumber: 11,
        inflowCents: 0n,
        outflowCents: 0n,
        netCents: 0n,
      },
      {
        month: '2026-12',
        year: 2026,
        monthNumber: 12,
        inflowCents: 200_000_00n,
        outflowCents: 300_000_00n,
        netCents: -100_000_00n,
      },
    ])
  })
})
