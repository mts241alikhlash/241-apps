import type { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type {
  CategoryDirection,
  FundKind,
  FundRestriction,
} from '../../../../shared/domain/enums.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { CashRealizationAggregateRow } from '../../../domain/entities/budget.entity.js'

type BudgetDbClient = PrismaService | Prisma.TransactionClient

interface CashRealizationSqlRow {
  fund_id: string
  fund_code: string
  fund_name: string
  fund_kind: FundKind
  fund_restriction: FundRestriction
  category_id: string
  category_code: string
  category_name: string
  category_direction: CategoryDirection
  inflow_realized: string
  outflow_realized: string
}

export async function readCashRealizationFromPrisma(
  client: BudgetDbClient,
  startDate: Date,
  endDate: Date,
): Promise<CashRealizationAggregateRow[]> {
  const rows = await client.$queryRaw<CashRealizationSqlRow[]>`
    WITH cash_lines AS (
      SELECT jl.fund_id,
             COALESCE(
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
             ) AS category_id,
             COALESCE(orig.source_type, je.source_type)::text AS effective_source_type,
             jl.debit,
             jl.credit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      LEFT JOIN journal_entries orig ON orig.id = je.reverses_entry_id
      JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date >= ${startDate}::date
        AND je.entry_date <= ${endDate}::date
        AND COALESCE(orig.source_type, je.source_type) IN (
          'CASH_INFLOW',
          'BILL_PAYMENT',
          'ADMISSION_IMPORT',
          'CASH_OUTFLOW',
          'PAYROLL_IMPORT'
        )
    )
    SELECT cl.fund_id,
           f.code AS fund_code,
           f.name AS fund_name,
           f.kind::text AS fund_kind,
           f.restriction::text AS fund_restriction,
           cl.category_id,
           tc.code AS category_code,
           tc.name AS category_name,
           tc.direction::text AS category_direction,
           COALESCE(SUM(CASE
             WHEN cl.effective_source_type IN ('CASH_INFLOW', 'BILL_PAYMENT', 'ADMISSION_IMPORT')
               OR (cl.effective_source_type = 'PAYROLL_IMPORT' AND tc.direction = 'INFLOW')
             THEN cl.debit - cl.credit
             ELSE 0
           END), 0)::text AS inflow_realized,
           COALESCE(SUM(CASE
             WHEN cl.effective_source_type = 'CASH_OUTFLOW'
               OR (cl.effective_source_type = 'PAYROLL_IMPORT' AND tc.direction = 'OUTFLOW')
             THEN cl.credit - cl.debit
             ELSE 0
           END), 0)::text AS outflow_realized
    FROM cash_lines cl
    JOIN funds f ON f.id = cl.fund_id
    JOIN transaction_categories tc ON tc.id = cl.category_id
    GROUP BY cl.fund_id,
             f.code,
             f.name,
             f.kind,
             f.restriction,
             cl.category_id,
             tc.code,
             tc.name,
             tc.direction
    ORDER BY f.code ASC, tc.direction ASC, tc.code ASC
  `

  return rows.map((row) => ({
    fundId: row.fund_id,
    fundCode: row.fund_code,
    fundName: row.fund_name,
    fundKind: row.fund_kind,
    fundRestriction: row.fund_restriction,
    categoryId: row.category_id,
    categoryCode: row.category_code,
    categoryName: row.category_name,
    categoryDirection: row.category_direction,
    inflowRealizedCents: parseRupiahToCents(row.inflow_realized),
    outflowRealizedCents: parseRupiahToCents(row.outflow_realized),
  }))
}

export async function readCategoryOutflowRealizedFromPrisma(
  client: BudgetDbClient,
  input: {
    startDate: Date
    endDate: Date
    fundId: string
    categoryId: string
  },
): Promise<bigint> {
  const rows = await client.$queryRaw<{ realized: string }[]>`
    WITH outflow_cash_lines AS (
      SELECT COALESCE(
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
             ) AS category_id,
             jl.debit,
             jl.credit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      LEFT JOIN journal_entries orig ON orig.id = je.reverses_entry_id
      JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date >= ${input.startDate}::date
        AND je.entry_date <= ${input.endDate}::date
        AND jl.fund_id = ${input.fundId}::uuid
        AND COALESCE(orig.source_type, je.source_type) IN ('CASH_OUTFLOW', 'PAYROLL_IMPORT')
    )
    SELECT COALESCE(SUM(credit - debit), 0)::text AS realized
    FROM outflow_cash_lines
    WHERE category_id = ${input.categoryId}::uuid
  `

  return parseRupiahToCents(rows[0]?.realized ?? '0')
}
