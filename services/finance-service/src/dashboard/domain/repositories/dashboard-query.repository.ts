import type {
  DashboardBillItemRecapRow,
  DashboardDailyReceiptSources,
  DashboardOpenPayerReceivableRow,
  MonthlyFlowRawRow,
} from '../entities/dashboard.entity.js'

export abstract class IDashboardQueryRepository {
  abstract getPendingApprovalCount(): Promise<number>
  abstract getMonthlyCashFlows(
    fromDate: Date,
    toExclusiveDate: Date,
  ): Promise<MonthlyFlowRawRow[]>
  abstract getDailyReceiptSources(
    targetDate: Date,
  ): Promise<DashboardDailyReceiptSources>
  abstract getOpenReceivablesByPayer(): Promise<
    DashboardOpenPayerReceivableRow[]
  >
  abstract getBillItemRecapRows(
    academicYearId?: string,
  ): Promise<DashboardBillItemRecapRow[]>
}
