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

export interface OverBudgetDetails {
  planned: number
  realized: number
  requested: number
  projected: number
  overage: number
  fundName?: string
  categoryName?: string
}

export function extractOverBudgetDetails(
  error: unknown,
  fallbackRequested = 0,
): OverBudgetDetails {
  const shape = error as {
    response?: {
      data?: {
        message?: string | string[]
        details?: Record<string, unknown>
      }
    }
  }
  const details = shape?.response?.data?.details
  const message = Array.isArray(shape?.response?.data?.message)
    ? shape.response.data.message.join(' ')
    : (shape?.response?.data?.message ?? '')
  const numFromDetails = (key: string): number | undefined => {
    const val = details?.[key]
    return typeof val === 'number' && Number.isFinite(val) ? val : undefined
  }
  const numFromMessage = (label: string): number | undefined => {
    const match = new RegExp(`${label}:\\s*(-?\\d+(?:\\.\\d+)?)`, 'i').exec(
      message,
    )
    return match ? Number(match[1]) : undefined
  }
  const planned =
    numFromDetails('planned') ??
    numFromDetails('plannedAmount') ??
    numFromMessage('planned') ??
    0
  const realized =
    numFromDetails('realized') ??
    numFromDetails('realizedBefore') ??
    numFromMessage('realized') ??
    0
  const requested =
    numFromDetails('requested') ??
    numFromDetails('amount') ??
    numFromMessage('requested') ??
    fallbackRequested
  const projected =
    numFromDetails('projected') ??
    numFromMessage('projected') ??
    realized + requested
  const overage =
    numFromDetails('overage') ??
    numFromMessage('overage') ??
    Math.max(0, projected - planned)
  const fundName =
    typeof details?.fundName === 'string' ? details.fundName : undefined
  const categoryName =
    typeof details?.categoryName === 'string' ? details.categoryName : undefined
  return {
    planned,
    realized,
    requested,
    projected,
    overage,
    fundName,
    categoryName,
  }
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '-'
  }
  return `${new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)}%`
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
