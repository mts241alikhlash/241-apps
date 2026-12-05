import type { MonthlyFlowRawRow } from '../entities/dashboard.entity.js'

export abstract class IDashboardQueryRepository {
  abstract getPendingApprovalCount(): Promise<number>
  abstract getMonthlyCashFlows(
    fromDate: Date,
    toExclusiveDate: Date,
  ): Promise<MonthlyFlowRawRow[]>
}
