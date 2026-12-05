import { PrismaService } from '../../../../core/database/prisma.service.js'
import type {
  AccountType,
  FundRestriction,
  JournalSourceType,
  NormalBalance,
} from '../../../../shared/domain/enums.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  RawActivityAggregate,
  RawRestrictedAccountAggregate,
} from '../../../domain/policies/isak35-statements.policy.js'
import type { ActivityQueryResult } from '../../../domain/repositories/report-query.repository.js'

const DAY_MS = 86_400_000

export async function readActivityFromPrisma(
  prisma: PrismaService,
  filter: { fromDate: Date; toDate: Date },
): Promise<ActivityQueryResult> {
  const toExclusiveDate = new Date(filter.toDate.getTime() + DAY_MS)

  const [beginningRows, periodRows] = await Promise.all([
    prisma.$queryRaw<{ restriction: FundRestriction; net_amount: string }[]>`
      SELECT COALESCE(f.restriction, 'UNRESTRICTED')::text AS restriction,
             COALESCE(SUM(jl.credit - jl.debit), 0)::text AS net_amount
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      JOIN accounts a ON a.id = jl.account_id
      LEFT JOIN funds f ON f.id = jl.fund_id
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date < ${filter.fromDate}::date
        AND a.type IN ('NET_ASSET', 'REVENUE', 'EXPENSE')
      GROUP BY COALESCE(f.restriction, 'UNRESTRICTED')
    `,
    prisma.$queryRaw<
      {
        account_id: string
        account_code: string
        account_name: string
        account_type: AccountType
        normal_balance: NormalBalance
        restriction: FundRestriction
        effective_source_type: JournalSourceType
        debit: string
        credit: string
      }[]
    >`
      SELECT a.id AS account_id,
             a.code AS account_code,
             a.name AS account_name,
             a.type::text AS account_type,
             a.normal_balance::text AS normal_balance,
             COALESCE(f.restriction, 'UNRESTRICTED')::text AS restriction,
             COALESCE(orig.source_type, je.source_type)::text AS effective_source_type,
             COALESCE(SUM(jl.debit), 0)::text AS debit,
             COALESCE(SUM(jl.credit), 0)::text AS credit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      LEFT JOIN journal_entries orig ON orig.id = je.reverses_entry_id
      JOIN accounts a ON a.id = jl.account_id
      LEFT JOIN funds f ON f.id = jl.fund_id
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date >= ${filter.fromDate}::date
        AND je.entry_date < ${toExclusiveDate}::date
        AND a.type IN ('REVENUE', 'EXPENSE', 'NET_ASSET')
      GROUP BY a.id, a.code, a.name, a.type, a.normal_balance,
               COALESCE(f.restriction, 'UNRESTRICTED'),
               COALESCE(orig.source_type, je.source_type)
      ORDER BY a.code ASC
    `,
  ])

  let unrestrictedCents = 0n
  let restrictedCents = 0n
  for (const row of beginningRows) {
    const val = parseRupiahToCents(row.net_amount)
    if (row.restriction === 'RESTRICTED') {
      restrictedCents += val
    } else {
      unrestrictedCents += val
    }
  }

  const aggregates: RawActivityAggregate[] = periodRows.map((row) => ({
    accountId: row.account_id,
    accountCode: row.account_code,
    accountName: row.account_name,
    accountType: row.account_type,
    normalBalance: row.normal_balance,
    restriction: row.restriction,
    effectiveSourceType: row.effective_source_type,
    debitCents: parseRupiahToCents(row.debit),
    creditCents: parseRupiahToCents(row.credit),
  }))

  return {
    beginningNetAssets: { unrestrictedCents, restrictedCents },
    aggregates,
  }
}

export async function readBalanceSheetFromPrisma(
  prisma: PrismaService,
  asOfDate: Date,
): Promise<RawRestrictedAccountAggregate[]> {
  const asOfExclusiveDate = new Date(asOfDate.getTime() + DAY_MS)

  const rows = await prisma.$queryRaw<
    {
      account_id: string
      account_code: string
      account_name: string
      account_type: AccountType
      normal_balance: NormalBalance
      restriction: FundRestriction
      debit: string
      credit: string
    }[]
  >`
    SELECT a.id AS account_id,
           a.code AS account_code,
           a.name AS account_name,
           a.type::text AS account_type,
           a.normal_balance::text AS normal_balance,
           COALESCE(f.restriction, 'UNRESTRICTED')::text AS restriction,
           COALESCE(SUM(jl.debit), 0)::text AS debit,
           COALESCE(SUM(jl.credit), 0)::text AS credit
    FROM journal_lines jl
    JOIN journal_entries je ON je.id = jl.journal_entry_id
    JOIN accounts a ON a.id = jl.account_id
    LEFT JOIN funds f ON f.id = jl.fund_id
    WHERE je.status IN ('POSTED', 'REVERSED')
      AND je.entry_date < ${asOfExclusiveDate}::date
    GROUP BY a.id, a.code, a.name, a.type, a.normal_balance,
             COALESCE(f.restriction, 'UNRESTRICTED')
    ORDER BY a.code ASC
  `

  return rows.map((row) => ({
    accountId: row.account_id,
    accountCode: row.account_code,
    accountName: row.account_name,
    accountType: row.account_type,
    normalBalance: row.normal_balance,
    restriction: row.restriction,
    debitCents: parseRupiahToCents(row.debit),
    creditCents: parseRupiahToCents(row.credit),
  }))
}
