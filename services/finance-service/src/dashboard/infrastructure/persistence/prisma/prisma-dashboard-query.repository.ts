import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type {
  DashboardBillItemRecapRow,
  DashboardDailyReceiptSources,
  DashboardOpenPayerReceivableRow,
  MonthlyFlowRawRow,
} from '../../../domain/entities/dashboard.entity.js'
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

  async getDailyReceiptSources(
    targetDate: Date,
  ): Promise<DashboardDailyReceiptSources> {
    const [allocRows, cashRows, admissionRows, savingsAgg] = await Promise.all([
      this.prisma.studentPaymentAllocation.findMany({
        where: {
          payment: {
            status: 'POSTED',
            paymentDate: targetDate,
          },
        },
        select: {
          amount: true,
          billItem: {
            select: {
              feeType: { select: { code: true } },
              fund: { select: { code: true } },
              category: { select: { code: true } },
            },
          },
        },
      }),
      this.prisma.cashTransaction.findMany({
        where: {
          status: 'APPROVED',
          direction: 'INFLOW',
          transactionDate: targetDate,
        },
        select: {
          amount: true,
          fund: { select: { code: true } },
          category: { select: { code: true } },
        },
      }),
      this.prisma.$queryRaw<{ amount: string }[]>`
        SELECT COALESCE(SUM(jl.debit - jl.credit), 0)::text AS amount
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.journal_entry_id
        LEFT JOIN journal_entries orig ON orig.id = je.reverses_entry_id
        JOIN cash_accounts ca ON ca.coa_account_id = jl.account_id AND ca.deleted_at IS NULL
        WHERE je.status IN ('POSTED', 'REVERSED')
          AND je.entry_date = ${formatWibDate(targetDate)}::date
          AND COALESCE(orig.source_type, je.source_type)::text = 'ADMISSION_IMPORT'
      `,
      this.prisma.studentSavingsTransaction.aggregate({
        where: {
          status: 'POSTED',
          type: 'DEPOSIT',
          transactionDate: targetDate,
        },
        _sum: { amount: true },
      }),
    ])

    return {
      paymentAllocations: allocRows.map((row) => ({
        feeTypeCode: row.billItem.feeType.code,
        fundCode: row.billItem.fund.code,
        categoryCode: row.billItem.category.code,
        amountCents: parseRupiahToCents(row.amount.toString()),
      })),
      cashInflows: cashRows.map((row) => ({
        fundCode: row.fund.code,
        categoryCode: row.category.code,
        amountCents: parseRupiahToCents(row.amount.toString()),
      })),
      admissionImportNetCents: parseRupiahToCents(
        admissionRows[0]?.amount ?? '0',
      ),
      savingsDepositsCents: parseRupiahToCents(
        savingsAgg._sum.amount?.toString() ?? '0',
      ),
    }
  }

  async getOpenReceivablesByPayer(): Promise<
    DashboardOpenPayerReceivableRow[]
  > {
    const bills = await this.prisma.studentBill.findMany({
      where: {
        status: { in: ['OPEN', 'PARTIAL'] },
      },
      select: {
        payerUserId: true,
        payerKind: true,
        totalAmount: true,
        waivedAmount: true,
        writtenOffAmount: true,
        paidAmount: true,
      },
    })

    const byPayer = new Map<string, DashboardOpenPayerReceivableRow>()
    for (const bill of bills) {
      const remaining =
        parseRupiahToCents(bill.totalAmount.toString()) -
        parseRupiahToCents(bill.waivedAmount.toString()) -
        parseRupiahToCents(bill.writtenOffAmount.toString()) -
        parseRupiahToCents(bill.paidAmount.toString())
      if (remaining <= 0n) continue

      const existing = byPayer.get(bill.payerUserId)
      if (existing) {
        existing.remainingAmountCents += remaining
      } else {
        byPayer.set(bill.payerUserId, {
          payerUserId: bill.payerUserId,
          payerKind: bill.payerKind,
          remainingAmountCents: remaining,
        })
      }
    }

    return [...byPayer.values()]
  }

  async getBillItemRecapRows(
    academicYearId?: string,
  ): Promise<DashboardBillItemRecapRow[]> {
    const items = await this.prisma.studentBillItem.findMany({
      where: {
        isVoided: false,
        bill: {
          status: { not: 'VOIDED' },
          ...(academicYearId ? { academicYearId } : {}),
        },
      },
      select: {
        payerUserId: true,
        feeTypeId: true,
        amount: true,
        waivedAmount: true,
        writtenOffAmount: true,
        paidAmount: true,
        bill: { select: { payerKind: true } },
        feeType: { select: { code: true, name: true } },
        fund: { select: { code: true } },
      },
    })

    return items.map((item) => {
      const netBilled =
        parseRupiahToCents(item.amount.toString()) -
        parseRupiahToCents(item.waivedAmount.toString()) -
        parseRupiahToCents(item.writtenOffAmount.toString())
      return {
        payerUserId: item.payerUserId,
        payerKind: item.bill.payerKind,
        feeTypeId: item.feeTypeId,
        feeTypeCode: item.feeType.code,
        feeTypeName: item.feeType.name,
        fundCode: item.fund.code,
        billedAmountCents: netBilled > 0n ? netBilled : 0n,
        paidAmountCents: parseRupiahToCents(item.paidAmount.toString()),
      }
    })
  }
}
