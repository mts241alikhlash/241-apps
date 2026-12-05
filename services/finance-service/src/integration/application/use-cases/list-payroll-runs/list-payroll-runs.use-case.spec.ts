import type {
  IPayrollRunsPort,
  PayrollRunRef,
} from '../../../../platform/payroll-runs/payroll-runs.port.js'
import type { IIntegrationJournalRepository } from '../../../domain/repositories/integration-journal.repository.js'
import { ListPayrollRunsUseCase } from './list-payroll-runs.use-case.js'

const RUN_1 = '11111111-1111-4111-8111-111111111101'
const RUN_2 = '11111111-1111-4111-8111-111111111102'
const JOURNAL_1 = '22222222-2222-4222-8222-222222222201'

function makeRun(
  overrides: Partial<PayrollRunRef> & { id: string },
): PayrollRunRef {
  return {
    year: 2026,
    month: 11,
    kind: 'ORIGINAL',
    sequence: 1,
    status: 'APPROVED',
    note: null,
    approvedAt: '2026-11-29T10:00:00.000Z',
    createdAt: '2026-11-28T09:00:00.000Z',
    totals: {
      employeeCount: 40,
      gross: '150000000',
      deductions: '3000000',
      net: '147000000',
    },
    ...overrides,
  }
}

describe('ListPayrollRunsUseCase', () => {
  it('fetches APPROVED runs and marks ORIGINAL (seq 1) superseded when ADJUSTMENT (seq 1) is APPROVED', async () => {
    const payrollRuns: IPayrollRunsPort = {
      listRuns: vi.fn().mockResolvedValue([
        makeRun({ id: RUN_1, kind: 'ORIGINAL', sequence: 1 }),
        makeRun({
          id: RUN_2,
          kind: 'ADJUSTMENT',
          sequence: 1,
          totals: {
            employeeCount: 40,
            gross: '150500000',
            deductions: '3000000',
            net: '147500000',
          },
        }),
      ]),
    }
    const integrationJournals: IIntegrationJournalRepository = {
      findPostedBySourceRefs: vi.fn().mockResolvedValue([
        {
          id: JOURNAL_1,
          entryNumber: 'KK-202612-0001',
          sourceId: RUN_1,
          sourceRef: `PAYROLL_RUN:${RUN_1}`,
          cashNetOutflowCents: 147_000_000_00n,
        },
      ]),
      acquirePayrollPeriodLock: vi.fn(),
    }

    const useCase = new ListPayrollRunsUseCase(payrollRuns, integrationJournals)
    const items = await useCase.execute({ year: 2026 })

    expect(payrollRuns.listRuns).toHaveBeenCalledWith({
      status: 'APPROVED',
      year: 2026,
    })
    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      id: RUN_2,
      superseded: false,
      postedNetCents: 147_000_000_00n,
      deltaNetCents: 500_000_00n,
      importedJournalId: null,
    })
    expect(items[1]).toMatchObject({
      id: RUN_1,
      superseded: true,
      postedNetCents: 147_000_000_00n,
      deltaNetCents: 0n,
      importedJournalId: JOURNAL_1,
    })
  })
})
