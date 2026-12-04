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
      SELECT TO_CHAR(je.entry_date, 'YYYY-MM') AS month,
             COALESCE(SUM(CASE
               WHEN COALESCE(orig.source_type, je.source_type) IN ('CASH_INFLOW', 'BILL_PAYMENT', 'ADMISSION_IMPORT')
               THEN jl.debit - jl.credit
               ELSE 0
             END), 0)::text AS inflow,
             COALESCE(SUM(CASE
               WHEN COALESCE(orig.source_type, je.source_type) IN ('CASH_OUTFLOW', 'PAYROLL_IMPORT')
               THEN jl.credit - jl.debit
               ELSE 0
             END), 0)::text AS outflow
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      LEFT JOIN journal_entries orig ON orig.id = je.reverses_entry_id
      JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
      WHERE je.status IN ('POSTED', 'REVERSED')
        AND je.entry_date >= ${fromDate}::date
        AND je.entry_date < ${toExclusiveDate}::date
      GROUP BY TO_CHAR(je.entry_date, 'YYYY-MM')
      ORDER BY month ASC
    `

    return rows.map((row) => ({
      month: row.month,
      inflowCents: parseRupiahToCents(row.inflow),
      outflowCents: parseRupiahToCents(row.outflow),
    }))
  }
}
