import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  isDecimalString,
  isOptionalString,
  isRecord,
} from '../shared/payload-guards.js'
import {
  IPayrollRunsPort,
  PAYROLL_RUN_KINDS,
  PAYROLL_RUN_STATUSES,
  type PayrollRunKindFilter,
  type PayrollRunRef,
  type PayrollRunsQuery,
  type PayrollRunStatusFilter,
} from './payroll-runs.port.js'

const HR_URL_KEY = 'HR_SERVICE_URL'
const KIND_SET = new Set<string>(PAYROLL_RUN_KINDS)
const STATUS_SET = new Set<string>(PAYROLL_RUN_STATUSES)

@Injectable()
export class HttpPayrollRunsAdapter extends IPayrollRunsPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async listRuns(query?: PayrollRunsQuery): Promise<PayrollRunRef[]> {
    const params = new URLSearchParams()
    if (query?.year !== undefined) {
      params.set('year', String(query.year))
    }
    if (query?.status) {
      params.set('status', query.status)
    }
    const qs = params.toString()
    const path = qs ? `/payroll/internal/runs?${qs}` : '/payroll/internal/runs'

    const data = await this.client.getData(HR_URL_KEY, path)
    if (!Array.isArray(data)) return this.client.malformed(HR_URL_KEY)

    return (data as unknown[]).map((row) => this.parseRow(row))
  }

  private parseRow(row: unknown): PayrollRunRef {
    if (
      !isRecord(row) ||
      typeof row.id !== 'string' ||
      typeof row.year !== 'number' ||
      !Number.isInteger(row.year) ||
      row.year < 1 ||
      typeof row.month !== 'number' ||
      !Number.isInteger(row.month) ||
      row.month < 1 ||
      row.month > 12 ||
      typeof row.kind !== 'string' ||
      !KIND_SET.has(row.kind) ||
      typeof row.sequence !== 'number' ||
      !Number.isInteger(row.sequence) ||
      row.sequence < 1 ||
      typeof row.status !== 'string' ||
      !STATUS_SET.has(row.status) ||
      !isOptionalString(row.note) ||
      !isOptionalString(row.approvedAt) ||
      typeof row.createdAt !== 'string' ||
      !isRecord(row.totals) ||
      typeof row.totals.employeeCount !== 'number' ||
      !Number.isInteger(row.totals.employeeCount) ||
      row.totals.employeeCount < 0 ||
      !isDecimalString(row.totals.gross) ||
      !isDecimalString(row.totals.deductions) ||
      !isDecimalString(row.totals.net)
    ) {
      return this.client.malformed(HR_URL_KEY)
    }

    return {
      id: row.id,
      year: row.year,
      month: row.month,
      kind: row.kind as PayrollRunKindFilter,
      sequence: row.sequence,
      status: row.status as PayrollRunStatusFilter,
      note: typeof row.note === 'string' ? row.note : null,
      approvedAt: typeof row.approvedAt === 'string' ? row.approvedAt : null,
      createdAt: row.createdAt,
      totals: {
        employeeCount: row.totals.employeeCount,
        gross: row.totals.gross,
        deductions: row.totals.deductions,
        net: row.totals.net,
      },
    }
  }
}
