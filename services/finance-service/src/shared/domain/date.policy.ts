import { schoolDate, schoolYearMonth } from '@mts241alikhlash/nest-core/time'

export interface FiscalPeriodRef {
  year: number
  month: number
  periodKey: string
}

export function toWibDate(at: Date, timeZone: string): Date {
  return schoolDate(at, timeZone)
}

export function formatWibDate(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function periodOfInstant(at: Date, timeZone: string): FiscalPeriodRef {
  const { year, month } = schoolYearMonth(at, timeZone)
  return {
    year,
    month,
    periodKey: `${year}${String(month).padStart(2, '0')}`,
  }
}

export function periodOfDate(date: Date): FiscalPeriodRef {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + 1
  return {
    year,
    month,
    periodKey: `${year}${String(month).padStart(2, '0')}`,
  }
}
