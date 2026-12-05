import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { MonthlyFlowRawRow } from '../../../domain/entities/dashboard.entity.js'
import { IDashboardQueryRepository } from '../../../domain/repositories/dashboard-query.repository.js'

@Injectable()
export class PrismaDashboardQueryRepository extends IDashboardQueryRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async getPendingApprovalCount(): Promise<number> {
    return this.prisma.cashTransaction.count({
      where: { status: 'PENDING_APPROVAL' },
    })
  }

  async getMonthlyCashFlows(
    fromDate: Date,
    toExclusiveDate: Date,
  ): Promise<MonthlyFlowRawRow[]> {
    const rows = await this.prisma.$queryRaw<
      { month: string; inflow: string; outflow: string }[]
    >`
      WITH cash_lines AS (
        SELECT TO_CHAR(je.entry_date, 'YYYY-MM') AS month,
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
          AND je.entry_date >= ${fromDate}::date
          AND je.entry_date < ${toExclusiveDate}::date
      )
      SELECT cl.month,
             COALESCE(SUM(CASE
               WHEN cl.effective_source_type IN ('CASH_INFLOW', 'BILL_PAYMENT', 'ADMISSION_IMPORT')
                 OR (cl.effective_source_type = 'PAYROLL_IMPORT' AND tc.direction = 'INFLOW')
               THEN cl.debit - cl.credit
               ELSE 0
             END), 0)::text AS inflow,
             COALESCE(SUM(CASE
               WHEN cl.effective_source_type = 'CASH_OUTFLOW'
                 OR (cl.effective_source_type = 'PAYROLL_IMPORT' AND (tc.direction IS NULL OR tc.direction = 'OUTFLOW'))
               THEN cl.credit - cl.debit
               ELSE 0
             END), 0)::text AS outflow
      FROM cash_lines cl
      LEFT JOIN transaction_categories tc ON tc.id = cl.category_id
      GROUP BY cl.month
      ORDER BY cl.month ASC
    `

    return rows.map((row) => ({
      month: row.month,
      inflowCents: parseRupiahToCents(row.inflow),
      outflowCents: parseRupiahToCents(row.outflow),
    }))
  }
}
