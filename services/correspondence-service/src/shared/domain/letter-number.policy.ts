import { schoolDate } from '@mts241alikhlash/nest-core/time'

const DEFAULT_TIME_ZONE = 'Asia/Jakarta'

const ROMAN_MONTHS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
] as const

export function toRomanMonth(month: number): string {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid month number: ${month}`)
  }
  return ROMAN_MONTHS[month - 1]
}

export function resolveLetterYear(
  date: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
): number {
  const zoned = schoolDate(date, timeZone)
  return zoned.getUTCFullYear()
}

export interface FormatLetterNumberParams {
  pattern: string
  sequenceNumber: number
  padding: number
  institutionCode: string
  categoryCode: string
  letterDate: Date
  timeZone?: string
}

export function formatLetterNumber(params: FormatLetterNumberParams): string {
  const zoned = schoolDate(
    params.letterDate,
    params.timeZone ?? DEFAULT_TIME_ZONE,
  )
  const year = zoned.getUTCFullYear()
  const month = zoned.getUTCMonth() + 1
  const seq = String(params.sequenceNumber).padStart(params.padding, '0')
  const romanMonth = toRomanMonth(month)
  const numericMonth = String(month).padStart(2, '0')

  return params.pattern
    .replaceAll('{seq}', seq)
    .replaceAll('{inst}', params.institutionCode)
    .replaceAll('{code}', params.categoryCode)
    .replaceAll('{romanMonth}', romanMonth)
    .replaceAll('{month}', numericMonth)
    .replaceAll('{year}', String(year))
}
