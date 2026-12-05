import { ConfigService } from '@nestjs/config'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { ListAdmissionPaymentsUseCase } from '../../application/use-cases/list-admission-payments/list-admission-payments.use-case.js'
import type { ListPayrollRunsUseCase } from '../../application/use-cases/list-payroll-runs/list-payroll-runs.use-case.js'
import type { PostAdmissionPaymentsUseCase } from '../../application/use-cases/post-admission-payments/post-admission-payments.use-case.js'
import type { PostPayrollRunUseCase } from '../../application/use-cases/post-payroll-run/post-payroll-run.use-case.js'
import { IntegrationController } from './integration.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111101',
  sub: '11111111-1111-4111-8111-111111111101',
  sessionId: '11111111-1111-4111-8111-111111111199',
  identifier: 'bendahara',
  roles: ['TREASURER'],
}
const NOW = new Date('2026-12-04T00:00:00.000Z')
const PAYMENT_1 = '22222222-2222-4222-8222-222222222201'
const CASH_1 = '33333333-3333-4333-8333-333333333301'
const RUN_1 = '44444444-4444-4444-8444-444444444401'
const FUND_SPP = '55555555-5555-4555-8555-555555555501'

describe('IntegrationController', () => {
  it('delegates admission and payroll queue reads and posting mutations and maps DTOs', async () => {
    const listAdmissionPayments = {
      execute: vi.fn().mockResolvedValue([
        {
          paymentId: PAYMENT_1,
          applicationId: '66666666-6666-4666-8666-666666666601',
          registrationNumber: 'PPDB-2026-001',
          applicantName: 'Budi',
          waveName: 'Gelombang 1',
          amount: 200000,
          status: 'VERIFIED',
          transferDate: '2026-12-01T00:00:00.000Z',
          verifiedAt: '2026-12-02T00:00:00.000Z',
          bankAccount: null,
          importedJournalId: null,
          importedEntryNumber: null,
          statusMismatch: false,
        },
      ]),
    } as unknown as ListAdmissionPaymentsUseCase

    const postAdmissionPayments = {
      execute: vi.fn().mockResolvedValue({
        importedCount: 1,
        totalAmountCents: 200_000_00n,
        entries: [
          {
            id: '77777777-7777-4777-8777-777777777701',
            entryNumber: 'KM-202612-0001',
            entryDate: NOW,
            description: 'Penerimaan PPDB',
            sourceType: 'ADMISSION_IMPORT',
            sourceId: PAYMENT_1,
            sourceRef: `ADMISSION_PAYMENT:${PAYMENT_1}`,
            status: 'POSTED',
            reversesEntryId: null,
            reversedByEntryId: null,
            createdBy: ACTOR.id,
            createdAt: NOW,
            lines: [],
          },
        ],
      }),
    } as unknown as PostAdmissionPaymentsUseCase

    const listPayrollRuns = {
      execute: vi.fn().mockResolvedValue([
        {
          id: RUN_1,
          year: 2026,
          month: 11,
          kind: 'ORIGINAL',
          sequence: 1,
          status: 'APPROVED',
          note: null,
          approvedAt: '2026-11-29T00:00:00.000Z',
          createdAt: '2026-11-28T00:00:00.000Z',
          totals: {
            employeeCount: 40,
            gross: '150000000',
            deductions: '3000000',
            net: '147000000',
          },
          postedNetCents: 0n,
          deltaNetCents: 147_000_000_00n,
          superseded: false,
          importedJournalId: null,
          importedEntryNumber: null,
        },
      ]),
    } as unknown as ListPayrollRunsUseCase

    const postPayrollRun = {
      execute: vi.fn().mockResolvedValue({
        payrollRunId: RUN_1,
        year: 2026,
        month: 11,
        kind: 'ORIGINAL',
        sequence: 1,
        postedNetBeforeCents: 0n,
        deltaNetCents: 147_000_000_00n,
        postedNetAfterCents: 147_000_000_00n,
        journal: {
          id: '77777777-7777-4777-8777-777777777702',
          entryNumber: 'KK-202612-0001',
          entryDate: NOW,
          description: 'Pembayaran Gaji 2026-11',
          sourceType: 'PAYROLL_IMPORT',
          sourceId: RUN_1,
          sourceRef: `PAYROLL_RUN:${RUN_1}`,
          status: 'POSTED',
          reversesEntryId: null,
          reversedByEntryId: null,
          createdBy: ACTOR.id,
          createdAt: NOW,
          lines: [],
        },
      }),
    } as unknown as PostPayrollRunUseCase

    const controller = new IntegrationController(
      listAdmissionPayments,
      postAdmissionPayments,
      listPayrollRuns,
      postPayrollRun,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const admissions = await controller.getAdmissionPayments({ limit: 50 })
    expect(admissions[0]).toMatchObject({
      paymentId: PAYMENT_1,
      statusMismatch: false,
    })

    const postedAdmissions = await controller.postAdmissions(ACTOR, {
      paymentIds: [PAYMENT_1],
      cashAccountId: CASH_1,
      transactionDate: '2026-12-04',
    })
    expect(postedAdmissions.totalAmount).toBe(200000)

    const runs = await controller.getPayrollRuns({ year: 2026 })
    expect(runs[0]).toMatchObject({
      id: RUN_1,
      deltaNet: 147000000,
      totals: {
        employeeCount: 40,
        gross: 150000000,
        deductions: 3000000,
        net: 147000000,
      },
    })

    const postedPayroll = await controller.postPayroll(ACTOR, {
      payrollRunId: RUN_1,
      cashAccountId: CASH_1,
      transactionDate: '2026-12-04',
      allocations: [{ fundId: FUND_SPP, amount: 147000000 }],
    })
    expect(postedPayroll.deltaNet).toBe(147000000)
    expect(postedPayroll.journal.entryNumber).toBe('KK-202612-0001')
  })
})
