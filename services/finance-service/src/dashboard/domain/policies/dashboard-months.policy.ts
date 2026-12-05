import type {
  DashboardMonthlyPoint,
  MonthlyFlowRawRow,
} from '../entities/dashboard.entity.js'

export interface MonthSlot {
  year: number
  monthNumber: number
  month: string
}

export function formatYearMonthKey(year: number, monthNumber: number): string {
  return `${year}-${String(monthNumber).padStart(2, '0')}`
}

export function buildMonthWindow(
  endYear: number,
  endMonth: number,
  count: number,
): MonthSlot[] {
  const totalEndMonths = endYear * 12 + (endMonth - 1)
  const slots: MonthSlot[] = []
  for (let offset = count - 1; offset >= 0; offset--) {
    const index = totalEndMonths - offset
    const year = Math.floor(index / 12)
    const monthNumber = (index % 12) + 1
    slots.push({
      year,
      monthNumber,
      month: formatYearMonthKey(year, monthNumber),
    })
  }
  return slots
}

export function buildYearMonthWindow(year: number): MonthSlot[] {
  return buildMonthWindow(year, 12, 12)
}

export function monthSlotToRange(slots: readonly MonthSlot[]): {
  fromDate: Date
  toExclusiveDate: Date
} {
  const first = slots[0]
  const last = slots[slots.length - 1]
  return {
    fromDate: new Date(Date.UTC(first.year, first.monthNumber - 1, 1)),
    toExclusiveDate: new Date(Date.UTC(last.year, last.monthNumber, 1)),
  }
}

export function buildMonthlySeries(
  slots: readonly MonthSlot[],
  rows: readonly MonthlyFlowRawRow[],
): DashboardMonthlyPoint[] {
  const byMonth = new Map(rows.map((row) => [row.month, row]))
  return slots.map((slot) => {
    const row = byMonth.get(slot.month)
    const inflowCents = row?.inflowCents ?? 0n
    const outflowCents = row?.outflowCents ?? 0n
    return {
      month: slot.month,
      year: slot.year,
      monthNumber: slot.monthNumber,
      inflowCents,
      outflowCents,
      netCents: inflowCents - outflowCents,
    }
  })
}
