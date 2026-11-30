import { describe, expect, it } from 'vitest'
import { mergeTrend } from './attendanceService'

const point = (month: number, present: number, total: number) => ({
  year: 2026,
  month,
  monthLabel: String(month),
  PRESENT: present,
  SICK: 0,
  EXCUSED: 0,
  ABSENT: total - present,
  LATE: 0,
  total,
  percentage: Math.round((present / total) * 1000) / 10,
})

describe('mergeTrend', () => {
  it('sums each month across classes and recomputes the percentage', () => {
    const merged = mergeTrend([
      [point(9, 9, 10), point(8, 5, 10)],
      [point(9, 1, 10)],
    ])

    expect(merged.map((p) => [p.month, p.total, p.percentage])).toEqual([
      [8, 10, 50],
      [9, 20, 50],
    ])
  })
})
