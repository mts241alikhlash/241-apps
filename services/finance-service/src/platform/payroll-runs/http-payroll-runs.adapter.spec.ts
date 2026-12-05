import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpPayrollRunsAdapter } from './http-payroll-runs.adapter.js'

const RUN_1 = '11111111-1111-4111-8111-111111111101'
const RUN_2 = '11111111-1111-4111-8111-111111111102'
const ACTOR_1 = '22222222-2222-4222-8222-222222222201'

function build(getResponses: Record<string, unknown> = {}) {
  const getData = vi.fn((_key: string, path: string) => {
    const hit = Object.entries(getResponses).find(([prefix]) =>
      path.startsWith(prefix),
    )
    return Promise.resolve(hit ? hit[1] : undefined)
  })
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = {
    getData,
    malformed,
  } as unknown as ServiceClient
  return { adapter: new HttpPayrollRunsAdapter(client), getData }
}

describe('HttpPayrollRunsAdapter', () => {
  it('lists payroll runs matching PayrollRunResponseDto and forwards optional filters', async () => {
    const { adapter, getData } = build({
      '/payroll/internal/runs': [
        {
          id: RUN_1,
          year: 2026,
          month: 11,
          kind: 'ORIGINAL',
          sequence: 1,
          status: 'APPROVED',
          roundingRule: 'HALF_UP_RUPIAH',
          note: 'November payroll',
          submittedAt: '2026-11-28T09:00:00.000Z',
          approvedAt: '2026-11-29T10:00:00.000Z',
          createdAt: '2026-11-27T08:00:00.000Z',
          totals: {
            employeeCount: 40,
            gross: '150000000',
            deductions: '5000000',
            net: '145000000',
          },
          createdBy: { id: ACTOR_1, displayName: 'TU Keuangan' },
          submittedBy: { id: ACTOR_1, displayName: 'TU Keuangan' },
          approvedBy: { id: ACTOR_1, displayName: 'Kepala Madrasah' },
        },
        {
          id: RUN_2,
          year: 2026,
          month: 11,
          kind: 'ADJUSTMENT',
          sequence: 2,
          status: 'DRAFT',
          roundingRule: 'HALF_UP_RUPIAH',
          note: null,
          submittedAt: null,
          approvedAt: null,
          createdAt: '2026-11-30T08:00:00.000Z',
          totals: {
            employeeCount: 40,
            gross: '150500000',
            deductions: '5000000',
            net: '145500000',
          },
          createdBy: { id: ACTOR_1, displayName: 'TU Keuangan' },
          submittedBy: null,
          approvedBy: null,
        },
      ],
    })

    const filtered = await adapter.listRuns({ year: 2026, status: 'APPROVED' })

    expect(getData).toHaveBeenCalledWith(
      'HR_SERVICE_URL',
      '/payroll/internal/runs?year=2026&status=APPROVED',
    )
    expect(filtered).toEqual([
      {
        id: RUN_1,
        year: 2026,
        month: 11,
        kind: 'ORIGINAL',
        sequence: 1,
        status: 'APPROVED',
        note: 'November payroll',
        approvedAt: '2026-11-29T10:00:00.000Z',
        createdAt: '2026-11-27T08:00:00.000Z',
        totals: {
          employeeCount: 40,
          gross: '150000000',
          deductions: '5000000',
          net: '145000000',
        },
      },
      {
        id: RUN_2,
        year: 2026,
        month: 11,
        kind: 'ADJUSTMENT',
        sequence: 2,
        status: 'DRAFT',
        note: null,
        approvedAt: null,
        createdAt: '2026-11-30T08:00:00.000Z',
        totals: {
          employeeCount: 40,
          gross: '150500000',
          deductions: '5000000',
          net: '145500000',
        },
      },
    ])

    await expect(adapter.listRuns()).resolves.toHaveLength(2)
    expect(getData).toHaveBeenLastCalledWith(
      'HR_SERVICE_URL',
      '/payroll/internal/runs',
    )
  })

  it('fails closed with 503 on malformed payload, invalid enums, or non-numeric totals', async () => {
    const validRow = {
      id: RUN_1,
      year: 2026,
      month: 11,
      kind: 'ORIGINAL',
      sequence: 1,
      status: 'APPROVED',
      note: null,
      approvedAt: null,
      createdAt: '2026-11-27T08:00:00.000Z',
      totals: {
        employeeCount: 40,
        gross: '150000000',
        deductions: '5000000',
        net: '145000000',
      },
    }

    await expect(
      build({ '/payroll/internal/runs': 'not-array' }).adapter.listRuns(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/payroll/internal/runs': [{ ...validRow, kind: 'BONUS' }],
      }).adapter.listRuns(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/payroll/internal/runs': [{ ...validRow, month: 13 }],
      }).adapter.listRuns(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/payroll/internal/runs': [{ ...validRow, totals: null }],
      }).adapter.listRuns(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/payroll/internal/runs': [
          {
            ...validRow,
            totals: { ...validRow.totals, net: 'not-a-number' },
          },
        ],
      }).adapter.listRuns(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/payroll/internal/runs': [
          {
            ...validRow,
            totals: { ...validRow.totals, employeeCount: -1 },
          },
        ],
      }).adapter.listRuns(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/payroll/internal/runs': [{ ...validRow, sequence: 0 }],
      }).adapter.listRuns(),
    ).rejects.toThrow(ServiceUnavailableException)
  })
})
