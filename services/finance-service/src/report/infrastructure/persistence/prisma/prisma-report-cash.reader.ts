import { PrismaService } from '../../../../core/database/prisma.service.js'
import type {
  CategoryDirection,
  CategoryScope,
  JournalSourceType,
  JournalStatus,
} from '../../../../shared/domain/enums.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { RawCashbookLine } from '../../../domain/policies/cashbook-running-balance.policy.js'
import type { RawCashFlowAggregate } from '../../../domain/policies/trial-balance-cash-flow.policy.js'
import type {
  CashbookQueryResult,
  CashFlowQueryResult,
} from '../../../domain/repositories/report-query.repository.js'

const DAY_MS = 86_400_000

interface CashLineSqlRow {
  journal_entry_id: string
  entry_number: string
  entry_date: Date
  source_type: JournalSourceType
  status: JournalStatus
  description: string
  memo: string | null
  cash_account_id: string
  cash_account_code: string
  cash_account_name: string
  fund_id: string | null
  fund_code: string | null
  fund_name: string | null
  category_id: string | null
  category_code: string | null
  category_name: string | null
  category_direction: CategoryDirection | null
  category_scope: CategoryScope | null
  debit: string
  credit: string
}

export async function readCashbookFromPrisma(
  prisma: PrismaService,
  filter: {
    fromDate: Date
    toDate: Date
    cashCoaAccountId?: string
    fundId?: string
  },
): Promise<CashbookQueryResult> {
  const toExclusiveDate = new Date(filter.toDate.getTime() + DAY_MS)
  const cashCoaId = filter.cashCoaAccountId ?? null
  const fundId = filter.fundId ?? null

  const [openingRows, lineRows] = await Promise.all([
    prisma.$queryRaw<{ opening: string }[]>`
      SELECT COALESCE(SUM(jl.debit - jl.credit), 0)::text AS opening
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date < ${filter.fromDate}::date
        AND (${cashCoaId}::uuid IS NULL OR jl.account_id = ${cashCoaId}::uuid)
        AND (${fundId}::uuid IS NULL OR jl.fund_id = ${fundId}::uuid)
    `,
    prisma.$queryRaw<CashLineSqlRow[]>`
      SELECT je.id AS journal_entry_id,
             je.entry_number,
             je.entry_date,
             je.source_type::text AS source_type,
             je.status::text AS status,
             je.description,
             jl.memo,
             ca.id AS cash_account_id,
             ca.code AS cash_account_code,
             ca.name AS cash_account_name,
             f.id AS fund_id,
             f.code AS fund_code,
             f.name AS fund_name,
             tc.id AS category_id,
             tc.code AS category_code,
             tc.name AS category_name,
             tc.direction::text AS category_direction,
             tc.scope::text AS category_scope,
             jl.debit::text AS debit,
             jl.credit::text AS credit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
      LEFT JOIN funds f ON f.id = jl.fund_id
      LEFT JOIN transaction_categories tc ON tc.id = COALESCE(
        jl.category_id,
        (
          SELECT jl2.category_id
          FROM journal_lines jl2
          WHERE jl2.journal_entry_id = jl.journal_entry_id
            AND jl2.category_id IS NOT NULL
            AND (jl.fund_id IS NULL OR jl2.fund_id = jl.fund_id)
          ORDER BY jl2.line_order ASC
          LIMIT 1
        )
      )
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date >= ${filter.fromDate}::date
        AND je.entry_date < ${toExclusiveDate}::date
        AND (${cashCoaId}::uuid IS NULL OR jl.account_id = ${cashCoaId}::uuid)
        AND (${fundId}::uuid IS NULL OR jl.fund_id = ${fundId}::uuid)
      ORDER BY je.entry_date ASC, je.created_at ASC, je.entry_number ASC, jl.line_order ASC
    `,
  ])

  const lines: RawCashbookLine[] = lineRows.map((row) => ({
    journalEntryId: row.journal_entry_id,
    entryNumber: row.entry_number,
    entryDate: row.entry_date,
    sourceType: row.source_type,
    status: row.status,
    description: row.description,
    memo: row.memo,
    cashAccountId: row.cash_account_id,
    cashAccountCode: row.cash_account_code,
    cashAccountName: row.cash_account_name,
    fundId: row.fund_id,
    fundCode: row.fund_code,
    fundName: row.fund_name,
    categoryId: row.category_id,
    categoryCode: row.category_code,
    categoryName: row.category_name,
    categoryDirection: row.category_direction,
    categoryScope: row.category_scope,
    debitCents: parseRupiahToCents(row.debit),
    creditCents: parseRupiahToCents(row.credit),
  }))

  return {
    openingBalanceCents: parseRupiahToCents(openingRows[0]?.opening ?? '0'),
    lines,
  }
}

export async function readCashFlowFromPrisma(
  prisma: PrismaService,
  filter: {
    fromDate: Date
    toDate: Date
    fundId?: string
  },
): Promise<CashFlowQueryResult> {
  const toExclusiveDate = new Date(filter.toDate.getTime() + DAY_MS)
  const fundId = filter.fundId ?? null

  const [openingRows, flowRows] = await Promise.all([
    prisma.$queryRaw<{ opening: string }[]>`
      SELECT COALESCE(SUM(jl.debit - jl.credit), 0)::text AS opening
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date < ${filter.fromDate}::date
        AND (${fundId}::uuid IS NULL OR jl.fund_id = ${fundId}::uuid)
    `,
    prisma.$queryRaw<
      {
        effective_source_type: JournalSourceType
        category_id: string | null
        category_code: string | null
        category_name: string | null
        net_amount: string
      }[]
    >`
      SELECT COALESCE(orig.source_type, je.source_type)::text AS effective_source_type,
             tc.id AS category_id,
             tc.code AS category_code,
             tc.name AS category_name,
             COALESCE(SUM(jl.debit - jl.credit), 0)::text AS net_amount
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      LEFT JOIN journal_entries orig ON orig.id = je.reverses_entry_id
      JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
      LEFT JOIN transaction_categories tc ON tc.id = COALESCE(
        jl.category_id,
        (
          SELECT jl2.category_id
          FROM journal_lines jl2
          WHERE jl2.journal_entry_id = jl.journal_entry_id
            AND jl2.category_id IS NOT NULL
            AND (jl.fund_id IS NULL OR jl2.fund_id = jl.fund_id)
          ORDER BY jl2.line_order ASC
          LIMIT 1
        )
      )
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date >= ${filter.fromDate}::date
        AND je.entry_date < ${toExclusiveDate}::date
        AND (${fundId}::uuid IS NULL OR jl.fund_id = ${fundId}::uuid)
      GROUP BY COALESCE(orig.source_type, je.source_type), tc.id, tc.code, tc.name
      ORDER BY effective_source_type ASC, tc.code ASC NULLS LAST
    `,
  ])

  const rows: RawCashFlowAggregate[] = flowRows.map((row) => ({
    effectiveSourceType: row.effective_source_type,
    categoryId: row.category_id,
    categoryCode: row.category_code,
    categoryName: row.category_name,
    netCents: parseRupiahToCents(row.net_amount),
  }))

  return {
    openingCashCents: parseRupiahToCents(openingRows[0]?.opening ?? '0'),
    rows,
  }
}
