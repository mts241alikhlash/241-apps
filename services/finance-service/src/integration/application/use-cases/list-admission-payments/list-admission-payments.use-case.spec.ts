import type {
  AdmissionPaymentRef,
  IAdmissionPaymentsPort,
} from '../../../../platform/admission-payments/admission-payments.port.js'
import type { IIntegrationJournalRepository } from '../../../domain/repositories/integration-journal.repository.js'
import { ListAdmissionPaymentsUseCase } from './list-admission-payments.use-case.js'

const PAYMENT_1 = '11111111-1111-4111-8111-111111111101'
const PAYMENT_2 = '11111111-1111-4111-8111-111111111102'
const PAYMENT_3 = '11111111-1111-4111-8111-111111111103'
const PAYMENT_4 = '11111111-1111-4111-8111-111111111104'
const JOURNAL_3 = '22222222-2222-4222-8222-222222222203'

const row = (
  paymentId: string,
  amount: number,
  status: AdmissionPaymentRef['status'],
): AdmissionPaymentRef => ({
  paymentId,
  applicationId: '33333333-3333-4333-8333-333333333301',
  registrationNumber: `PPDB-${paymentId.slice(-2)}`,
  applicantName: `Applicant ${paymentId.slice(-2)}`,
  waveName: 'Gelombang 1',
  amount,
  status,
  transferDate: '2026-12-01T00:00:00.000Z',
  verifiedAt: status === 'VERIFIED' ? '2026-12-02T00:00:00.000Z' : null,
  bankAccount: null,
})

describe('ListAdmissionPaymentsUseCase', () => {
  it('joins VERIFIED and previously imported payments, omits amount <= 0, and flags statusMismatch', async () => {
    const admissionPayments: IAdmissionPaymentsPort = {
      listPayments: vi
        .fn()
        .mockResolvedValue([
          row(PAYMENT_1, 200000, 'VERIFIED'),
          row(PAYMENT_2, 0, 'VERIFIED'),
          row(PAYMENT_3, 200000, 'REJECTED'),
          row(PAYMENT_4, 200000, 'PENDING'),
        ]),
    }
    const integrationJournals: IIntegrationJournalRepository = {
      findPostedBySourceRefs: vi.fn().mockResolvedValue([
        {
          id: JOURNAL_3,
          entryNumber: 'KM-202612-0009',
          sourceId: PAYMENT_3,
          sourceRef: `ADMISSION_PAYMENT:${PAYMENT_3}`,
          cashNetOutflowCents: -200_000_00n,
        },
      ]),
      acquirePayrollPeriodLock: vi.fn(),
    }

    const useCase = new ListAdmissionPaymentsUseCase(
      admissionPayments,
      integrationJournals,
    )

    const result = await useCase.execute({ limit: 100 })

    expect(admissionPayments.listPayments).toHaveBeenCalledWith({
      statuses: ['VERIFIED', 'PENDING', 'REJECTED'],
      limit: 100,
    })
    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({
      paymentId: PAYMENT_1,
      importedJournalId: null,
      statusMismatch: false,
    })
    expect(result[1]).toMatchObject({
      paymentId: PAYMENT_3,
      importedJournalId: JOURNAL_3,
      importedEntryNumber: 'KM-202612-0009',
      statusMismatch: true,
    })
  })
})
