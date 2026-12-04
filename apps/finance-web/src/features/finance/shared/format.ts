import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { FINANCE_ERROR_MESSAGES, MONTH_NAMES } from './config'

const RUPIAH_FORMATTER = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const ACCOUNTING_DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return RUPIAH_FORMATTER.format(value)
}

export function formatMonthLabel(year: number, monthNumber: number): string {
  const monthName = MONTH_NAMES[monthNumber - 1] ?? String(monthNumber)
  return `${monthName} ${year}`
}

export function toAccountingDateInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(iso)
  return match ? match[1] : ''
}

export function formatAccountingDate(iso: string | null | undefined): string {
  const datePart = toAccountingDateInput(iso)
  if (!datePart) return '-'
  const [year, month, day] = datePart.split('-').map(Number)
  return ACCOUNTING_DATE_FORMATTER.format(
    new Date(Date.UTC(year, month - 1, day)),
  )
}

export function todayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
  }).format(new Date())
}

export function isOperationalFund(fund: {
  kind: string
  code: string
}): boolean {
  return fund.kind !== 'SAVINGS' && fund.code !== 'TABUNGAN'
}

export function computeDebitCreditTotals(
  lines: readonly { debit?: number | null; credit?: number | null }[],
): { totalDebit: number; totalCredit: number; isBalanced: boolean } {
  let totalDebit = 0
  let totalCredit = 0
  for (const line of lines) {
    totalDebit += Number(line.debit) || 0
    totalCredit += Number(line.credit) || 0
  }
  return {
    totalDebit,
    totalCredit,
    isBalanced: totalDebit > 0 && totalDebit === totalCredit,
  }
}

export function extractFinanceErrorCode(error: unknown): string | undefined {
  const shape = error as {
    code?: string
    response?: { data?: { code?: string } }
  }
  return shape?.response?.data?.code ?? shape?.code
}

export function downloadBlobFile(blob: Blob, fileName: string): void {
  if (typeof URL.createObjectURL !== 'function') return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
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
