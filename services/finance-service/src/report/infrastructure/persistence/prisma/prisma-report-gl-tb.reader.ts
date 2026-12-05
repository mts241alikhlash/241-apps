import { PrismaService } from '../../../../core/database/prisma.service.js'
import type {
  AccountType,
  JournalSourceType,
  JournalStatus,
  NormalBalance,
} from '../../../../shared/domain/enums.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { RawGeneralLedgerAccountInput } from '../../../domain/policies/cashbook-running-balance.policy.js'
import type { RawTrialBalanceRow } from '../../../domain/policies/trial-balance-cash-flow.policy.js'

const DAY_MS = 86_400_000

export async function readGeneralLedgerFromPrisma(
  prisma: PrismaService,
  filter: {
    fromDate: Date
    toDate: Date
    accountId?: string
    fundId?: string
  },
): Promise<RawGeneralLedgerAccountInput[]> {
  const toExclusiveDate = new Date(filter.toDate.getTime() + DAY_MS)
  const accountId = filter.accountId ?? null
  const fundId = filter.fundId ?? null

  const [openingRows, lineRows] = await Promise.all([
    prisma.$queryRaw<
      {
        account_id: string
        account_code: string
        account_name: string
        account_type: AccountType
        normal_balance: NormalBalance
        opening_debit: string
        opening_credit: string
      }[]
    >`
      SELECT a.id AS account_id,
             a.code AS account_code,
             a.name AS account_name,
             a.type::text AS account_type,
             a.normal_balance::text AS normal_balance,
             COALESCE(SUM(jl.debit), 0)::text AS opening_debit,
             COALESCE(SUM(jl.credit), 0)::text AS opening_credit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      JOIN accounts a ON a.id = jl.account_id
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date < ${filter.fromDate}::date
        AND (${accountId}::uuid IS NULL OR jl.account_id = ${accountId}::uuid)
        AND (${fundId}::uuid IS NULL OR jl.fund_id = ${fundId}::uuid)
      GROUP BY a.id, a.code, a.name, a.type, a.normal_balance
    `,
    prisma.$queryRaw<
      {
        account_id: string
        account_code: string
        account_name: string
        account_type: AccountType
        normal_balance: NormalBalance
        journal_entry_id: string
        entry_number: string
        entry_date: Date
        source_type: JournalSourceType
        status: JournalStatus
        description: string
        memo: string | null
        fund_id: string | null
        fund_code: string | null
        fund_name: string | null
        debit: string
        credit: string
      }[]
    >`
      SELECT a.id AS account_id,
             a.code AS account_code,
             a.name AS account_name,
             a.type::text AS account_type,
             a.normal_balance::text AS normal_balance,
             je.id AS journal_entry_id,
             je.entry_number,
             je.entry_date,
             je.source_type::text AS source_type,
             je.status::text AS status,
             je.description,
             jl.memo,
             f.id AS fund_id,
             f.code AS fund_code,
             f.name AS fund_name,
             jl.debit::text AS debit,
             jl.credit::text AS credit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      JOIN accounts a ON a.id = jl.account_id
      LEFT JOIN funds f ON f.id = jl.fund_id
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date >= ${filter.fromDate}::date
        AND je.entry_date < ${toExclusiveDate}::date
        AND (${accountId}::uuid IS NULL OR jl.account_id = ${accountId}::uuid)
        AND (${fundId}::uuid IS NULL OR jl.fund_id = ${fundId}::uuid)
      ORDER BY a.code ASC, je.entry_date ASC, je.created_at ASC, je.entry_number ASC, jl.line_order ASC
    `,
  ])

  const map = new Map<string, RawGeneralLedgerAccountInput>()

  for (const row of openingRows) {
    const openingDebitCents = parseRupiahToCents(row.opening_debit)
    const openingCreditCents = parseRupiahToCents(row.opening_credit)
    if (openingDebitCents === 0n && openingCreditCents === 0n) continue
    map.set(row.account_id, {
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType: row.account_type,
      normalBalance: row.normal_balance,
      openingDebitCents,
      openingCreditCents,
      lines: [],
    })
  }

  for (const row of lineRows) {
    let bucket = map.get(row.account_id)
    if (!bucket) {
      bucket = {
        accountId: row.account_id,
        accountCode: row.account_code,
        accountName: row.account_name,
        accountType: row.account_type,
        normalBalance: row.normal_balance,
        openingDebitCents: 0n,
        openingCreditCents: 0n,
        lines: [],
      }
      map.set(row.account_id, bucket)
    }
    bucket.lines.push({
      journalEntryId: row.journal_entry_id,
      entryNumber: row.entry_number,
      entryDate: row.entry_date,
      sourceType: row.source_type,
      status: row.status,
      description: row.description,
      memo: row.memo,
      fundId: row.fund_id,
      fundCode: row.fund_code,
      fundName: row.fund_name,
      debitCents: parseRupiahToCents(row.debit),
      creditCents: parseRupiahToCents(row.credit),
    })
  }

  return [...map.values()].sort((left, right) =>
    left.accountCode.localeCompare(right.accountCode),
  )
}

export async function readTrialBalanceFromPrisma(
  prisma: PrismaService,
  filter: {
    fromDate: Date | null
    asOfDate: Date
    fundId?: string
  },
): Promise<RawTrialBalanceRow[]> {
  const asOfExclusiveDate = new Date(filter.asOfDate.getTime() + DAY_MS)
  const fromDate = filter.fromDate
  const fundId = filter.fundId ?? null

  const rows = await prisma.$queryRaw<
    {
      account_id: string
      account_code: string
      account_name: string
      account_type: AccountType
      normal_balance: NormalBalance
      opening_debit: string
      opening_credit: string
      period_debit: string
      period_credit: string
    }[]
  >`
    SELECT a.id AS account_id,
           a.code AS account_code,
           a.name AS account_name,
           a.type::text AS account_type,
           a.normal_balance::text AS normal_balance,
           COALESCE(SUM(CASE
             WHEN ${fromDate}::date IS NOT NULL AND je.entry_date < ${fromDate}::date
             THEN jl.debit ELSE 0 END), 0)::text AS opening_debit,
           COALESCE(SUM(CASE
             WHEN ${fromDate}::date IS NOT NULL AND je.entry_date < ${fromDate}::date
             THEN jl.credit ELSE 0 END), 0)::text AS opening_credit,
           COALESCE(SUM(CASE
             WHEN ${fromDate}::date IS NULL OR je.entry_date >= ${fromDate}::date
             THEN jl.debit ELSE 0 END), 0)::text AS period_debit,
           COALESCE(SUM(CASE
             WHEN ${fromDate}::date IS NULL OR je.entry_date >= ${fromDate}::date
             THEN jl.credit ELSE 0 END), 0)::text AS period_credit
    FROM journal_lines jl
    JOIN journal_entries je ON je.id = jl.journal_entry_id
    JOIN accounts a ON a.id = jl.account_id
    WHERE je.status IN ('POSTED', 'REVERSED')
      AND je.entry_date < ${asOfExclusiveDate}::date
      AND (${fundId}::uuid IS NULL OR jl.fund_id = ${fundId}::uuid)
    GROUP BY a.id, a.code, a.name, a.type, a.normal_balance
    ORDER BY a.code ASC
  `

  return rows.map((row) => ({
    accountId: row.account_id,
    accountCode: row.account_code,
    accountName: row.account_name,
    accountType: row.account_type,
    normalBalance: row.normal_balance,
    openingDebitCents: parseRupiahToCents(row.opening_debit),
    openingCreditCents: parseRupiahToCents(row.opening_credit),
    periodDebitCents: parseRupiahToCents(row.period_debit),
    periodCreditCents: parseRupiahToCents(row.period_credit),
  }))
}
