export const PAYROLL_RUN_KINDS = ['ORIGINAL', 'ADJUSTMENT'] as const
export type PayrollRunKindFilter = (typeof PAYROLL_RUN_KINDS)[number]

export const PAYROLL_RUN_STATUSES = ['DRAFT', 'SUBMITTED', 'APPROVED'] as const
export type PayrollRunStatusFilter = (typeof PAYROLL_RUN_STATUSES)[number]

export interface PayrollRunsQuery {
  year?: number
  status?: PayrollRunStatusFilter
}

export interface PayrollRunTotalsRef {
  employeeCount: number
  gross: string
  deductions: string
  net: string
}

export interface PayrollRunRef {
  id: string
  year: number
  month: number
  kind: PayrollRunKindFilter
  sequence: number
  status: PayrollRunStatusFilter
  note: string | null
  approvedAt: string | null
  createdAt: string
  totals: PayrollRunTotalsRef
}

export abstract class IPayrollRunsPort {
  abstract listRuns(query?: PayrollRunsQuery): Promise<PayrollRunRef[]>
}
