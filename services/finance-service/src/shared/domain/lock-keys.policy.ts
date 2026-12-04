export function periodLockKey(year: number, month: number): string {
  return `period:${year}-${String(month).padStart(2, '0')}`
}

export function cashAccountLockKey(cashAccountId: string): string {
  return `cash_account:${cashAccountId}`
}

export function fundLockKey(fundId: string): string {
  return `fund:${fundId}`
}

export function sequenceLockKey(prefix: string, periodKey: string): string {
  return `seq:${prefix}:${periodKey}`
}

export function journalLockKey(journalEntryId: string): string {
  return `journal:${journalEntryId}`
}

export function sourceRefLockKey(sourceRef: string): string {
  return `source_ref:${sourceRef}`
}

export function sortLockKeys(keys: readonly string[]): string[] {
  const unique = [...new Set(keys.filter((key) => key.length > 0))]
  return unique.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

export function buildLedgerLockKeys(input: {
  period?: { year: number; month: number }
  cashAccountIds?: readonly string[]
  fundIds?: readonly string[]
  extraKeys?: readonly string[]
}): string[] {
  const keys: string[] = []
  if (input.period) {
    keys.push(periodLockKey(input.period.year, input.period.month))
  }
  for (const cashAccountId of input.cashAccountIds ?? []) {
    keys.push(cashAccountLockKey(cashAccountId))
  }
  for (const fundId of input.fundIds ?? []) {
    keys.push(fundLockKey(fundId))
  }
  for (const extraKey of input.extraKeys ?? []) {
    keys.push(extraKey)
  }
  return sortLockKeys(keys)
}
