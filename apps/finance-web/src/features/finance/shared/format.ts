import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { FINANCE_ERROR_MESSAGES, MONTH_NAMES } from './config'

const RUPIAH_FORMATTER = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return RUPIAH_FORMATTER.format(value)
}

export function formatMonthLabel(year: number, monthNumber: number): string {
  const monthName = MONTH_NAMES[monthNumber - 1] ?? String(monthNumber)
  return `${monthName} ${year}`
}

export function todayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
  }).format(new Date())
}

export function extractFinanceError(error: unknown, fallback: string): string {
  const shape = error as {
    code?: string
    message?: string
    response?: { data?: { code?: string; message?: string | string[] } }
  }
  const code = shape?.response?.data?.code ?? shape?.code
  if (code && FINANCE_ERROR_MESSAGES[code]) {
    return FINANCE_ERROR_MESSAGES[code]
  }
  const rawMessage = shape?.response?.data?.message
  if (typeof rawMessage === 'string' && rawMessage.trim().length > 0) {
    const translated = getIndonesianErrorMessage(error, '')
    return translated || rawMessage
  }
  if (Array.isArray(rawMessage) && rawMessage.length > 0) {
    return rawMessage.join(', ')
  }
  return getIndonesianErrorMessage(error, fallback)
}
