import type {
  AccountType,
  CategoryDirection,
  CategoryScope,
  JournalSourceType,
  JournalStatus,
  NormalBalance,
} from '../../../shared/domain/enums.js'
import { sumCents } from '../../../shared/domain/money.policy.js'
import type {
  CashbookEntry,
  CashbookReport,
  FundCashbookCategoryBreakdown,
  FundCashbookHeader,
  FundCashbookReport,
  GeneralLedgerAccount,
  GeneralLedgerEntry,
  GeneralLedgerReport,
} from '../entities/report.entity.js'

export interface RawCashbookLine {
  journalEntryId: string
  entryNumber: string
  entryDate: Date
  sourceType: JournalSourceType
  status: JournalStatus
  description: string
  memo: string | null
  cashAccountId: string
  cashAccountCode: string
  cashAccountName: string
  fundId: string | null
  fundCode: string | null
  fundName: string | null
  categoryId: string | null
  categoryCode: string | null
  categoryName: string | null
  categoryDirection: CategoryDirection | null
  categoryScope: CategoryScope | null
  debitCents: bigint
  creditCents: bigint
}

export interface RawGeneralLedgerLine {
  journalEntryId: string
  entryNumber: string
  entryDate: Date
  sourceType: JournalSourceType
  status: JournalStatus
  description: string
  memo: string | null
  fundId: string | null
  fundCode: string | null
  fundName: string | null
  debitCents: bigint
  creditCents: bigint
}

export interface RawGeneralLedgerAccountInput {
  accountId: string
  accountCode: string
  accountName: string
  accountType: AccountType
  normalBalance: NormalBalance
  openingDebitCents: bigint
  openingCreditCents: bigint
  lines: RawGeneralLedgerLine[]
}

function applyCashRunningBalances(
  openingBalanceCents: bigint,
  lines: readonly RawCashbookLine[],
): CashbookEntry[] {
  let running = openingBalanceCents
  return lines.map((line) => {
    running += line.debitCents - line.creditCents
    return {
      ...line,
      runningBalanceCents: running,
    }
  })
}

export function buildCashbookReport(input: {
  fromDate: Date
  toDate: Date
  cashAccountId: string | null
  fundId: string | null
  openingBalanceCents: bigint
  lines: readonly RawCashbookLine[]
}): CashbookReport {
  const entries = applyCashRunningBalances(
    input.openingBalanceCents,
    input.lines,
  )
  const totalDebitCents = sumCents(entries.map((entry) => entry.debitCents))
  const totalCreditCents = sumCents(entries.map((entry) => entry.creditCents))
  return {
    fromDate: input.fromDate,
    toDate: input.toDate,
    cashAccountId: input.cashAccountId,
    fundId: input.fundId,
    openingBalanceCents: input.openingBalanceCents,
    totalDebitCents,
    totalCreditCents,
    endingBalanceCents:
      input.openingBalanceCents + totalDebitCents - totalCreditCents,
    entries,
  }
}

export function buildFundCashbookReport(input: {
  fromDate: Date
  toDate: Date
  fund: FundCashbookHeader | null
  openingBalanceCents: bigint
  lines: readonly RawCashbookLine[]
}): FundCashbookReport {
  const entries = applyCashRunningBalances(
    input.openingBalanceCents,
    input.lines,
  )
  const totalDebitCents = sumCents(entries.map((entry) => entry.debitCents))
  const totalCreditCents = sumCents(entries.map((entry) => entry.creditCents))
  const groups = new Map<string, FundCashbookCategoryBreakdown>()

  for (const entry of entries) {
    const key = entry.categoryId ?? '__UNCATEGORIZED__'
    const existing = groups.get(key)
    const netDelta = entry.debitCents - entry.creditCents
    if (existing) {
      existing.debitCents += entry.debitCents
      existing.creditCents += entry.creditCents
      existing.netCents += netDelta
    } else {
      groups.set(key, {
        categoryId: entry.categoryId,
        categoryCode: entry.categoryCode,
        categoryName:
          entry.categoryName ?? 'Mutasi Tanpa Kategori (Transfer / Saldo Awal)',
        direction: entry.categoryDirection,
        scope: entry.categoryScope,
        debitCents: entry.debitCents,
        creditCents: entry.creditCents,
        netCents: netDelta,
      })
    }
  }

  const categoryBreakdown = [...groups.values()].sort((left, right) => {
    if (left.categoryId === null && right.categoryId !== null) return 1
    if (left.categoryId !== null && right.categoryId === null) return -1
    const dirLeft = left.direction ?? ''
    const dirRight = right.direction ?? ''
    if (dirLeft !== dirRight) return dirLeft.localeCompare(dirRight)
    return (left.categoryCode ?? '').localeCompare(right.categoryCode ?? '')
  })

  return {
    fromDate: input.fromDate,
    toDate: input.toDate,
    fund: input.fund,
    openingBalanceCents: input.openingBalanceCents,
    totalDebitCents,
    totalCreditCents,
    endingBalanceCents:
      input.openingBalanceCents + totalDebitCents - totalCreditCents,
    categoryBreakdown,
    entries,
  }
}

function signedAccountDelta(
  normalBalance: NormalBalance,
  debitCents: bigint,
  creditCents: bigint,
): bigint {
  return normalBalance === 'DEBIT'
    ? debitCents - creditCents
    : creditCents - debitCents
}

export function buildGeneralLedgerReport(input: {
  fromDate: Date
  toDate: Date
  accountId: string | null
  fundId: string | null
  accounts: readonly RawGeneralLedgerAccountInput[]
}): GeneralLedgerReport {
  const accounts: GeneralLedgerAccount[] = input.accounts.map((account) => {
    const openingBalanceCents = signedAccountDelta(
      account.normalBalance,
      account.openingDebitCents,
      account.openingCreditCents,
    )
    let running = openingBalanceCents
    const entries: GeneralLedgerEntry[] = account.lines.map((line) => {
      running += signedAccountDelta(
        account.normalBalance,
        line.debitCents,
        line.creditCents,
      )
      return { ...line, runningBalanceCents: running }
    })
    const totalDebitCents = sumCents(entries.map((entry) => entry.debitCents))
    const totalCreditCents = sumCents(entries.map((entry) => entry.creditCents))
    const endingBalanceCents =
      openingBalanceCents +
      signedAccountDelta(
        account.normalBalance,
        totalDebitCents,
        totalCreditCents,
      )

    return {
      accountId: account.accountId,
      accountCode: account.accountCode,
      accountName: account.accountName,
      accountType: account.accountType,
      normalBalance: account.normalBalance,
      openingBalanceCents,
      totalDebitCents,
      totalCreditCents,
      endingBalanceCents,
      entries,
    }
  })

  return {
    fromDate: input.fromDate,
    toDate: input.toDate,
    accountId: input.accountId,
    fundId: input.fundId,
    accounts,
  }
}
