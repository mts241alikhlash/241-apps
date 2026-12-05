import { BadRequestException, NotFoundException } from '@nestjs/common'
import { ApiBadRequestException } from '../../../core/filters/api-exception.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import type { AdmissionPaymentRef } from '../../../platform/admission-payments/admission-payments.port.js'
import {
  admissionSourceRef,
  buildAdmissionImportJournalLines,
  buildAdmissionPaymentQueue,
  pickDefaultPpdbInflowCategory,
  validateAdmissionPaymentSelection,
} from './admission-integration.policy.js'

const PAYMENT_1 = '11111111-1111-4111-8111-111111111101'
const PAYMENT_2 = '11111111-1111-4111-8111-111111111102'
const PAYMENT_3 = '11111111-1111-4111-8111-111111111103'
const PAYMENT_4 = '11111111-1111-4111-8111-111111111104'
const PAYMENT_5 = '11111111-1111-4111-8111-111111111105'
const APP_1 = '22222222-2222-4222-8222-222222222201'
const JOURNAL_1 = '33333333-3333-4333-8333-333333333301'
const JOURNAL_2 = '33333333-3333-4333-8333-333333333302'
const FUND_PPDB = '44444444-4444-4444-8444-444444444401'
const CAT_PPDB = '55555555-5555-4555-8555-555555555501'
const CAT_GEDUNG = '55555555-5555-4555-8555-555555555502'
const COA_CASH = '66666666-6666-4666-8666-666666661101'
const COA_4102 = '66666666-6666-4666-8666-666666664102'

function makePayment(
  overrides: Partial<AdmissionPaymentRef> & { paymentId: string },
): AdmissionPaymentRef {
  return {
    applicationId: APP_1,
    registrationNumber: 'PPDB-2026-001',
    applicantName: 'Calon Santri',
    waveName: 'Gelombang 1',
    amount: 200000,
    status: 'VERIFIED',
    transferDate: '2026-12-01T00:00:00.000Z',
    verifiedAt: '2026-12-02T08:00:00.000Z',
    bankAccount: null,
    ...overrides,
  }
}

describe('admission-integration.policy', () => {
  it('excludes amount <= 0 and unimported non-VERIFIED rows while flagging imported non-VERIFIED rows as statusMismatch', () => {
    const payments: AdmissionPaymentRef[] = [
      makePayment({ paymentId: PAYMENT_1, amount: 200000, status: 'VERIFIED' }),
      makePayment({ paymentId: PAYMENT_2, amount: 0, status: 'VERIFIED' }),
      makePayment({ paymentId: PAYMENT_3, amount: -5000, status: 'VERIFIED' }),
      makePayment({ paymentId: PAYMENT_4, amount: 200000, status: 'PENDING' }),
      makePayment({ paymentId: PAYMENT_5, amount: 200000, status: 'REJECTED' }),
    ]
    const postedBySourceRef = new Map([
      [
        admissionSourceRef(PAYMENT_5),
        {
          id: JOURNAL_1,
          entryNumber: 'KM-202612-0001',
          sourceId: PAYMENT_5,
          sourceRef: admissionSourceRef(PAYMENT_5),
          cashNetOutflowCents: -200_000_00n,
        },
      ],
      [
        admissionSourceRef(PAYMENT_2),
        {
          id: JOURNAL_2,
          entryNumber: 'KM-202612-0002',
          sourceId: PAYMENT_2,
          sourceRef: admissionSourceRef(PAYMENT_2),
          cashNetOutflowCents: 0n,
        },
      ],
    ])

    const queue = buildAdmissionPaymentQueue(payments, postedBySourceRef)

    expect(queue).toHaveLength(2)
    expect(queue[0]).toMatchObject({
      paymentId: PAYMENT_1,
      importedJournalId: null,
      importedEntryNumber: null,
      statusMismatch: false,
    })
    expect(queue[1]).toMatchObject({
      paymentId: PAYMENT_5,
      importedJournalId: JOURNAL_1,
      importedEntryNumber: 'KM-202612-0001',
      statusMismatch: true,
    })
  })

  it('rejects duplicate, missing, zero-amount, and non-VERIFIED admission payment selections', () => {
    const verified = makePayment({
      paymentId: PAYMENT_1,
      amount: 250000,
      status: 'VERIFIED',
    })
    const freeWave = makePayment({
      paymentId: PAYMENT_2,
      amount: 0,
      status: 'VERIFIED',
    })
    const pending = makePayment({
      paymentId: PAYMENT_3,
      amount: 250000,
      status: 'PENDING',
    })
    const byId = new Map([
      [PAYMENT_1, verified],
      [PAYMENT_2, freeWave],
      [PAYMENT_3, pending],
    ])

    expect(() =>
      validateAdmissionPaymentSelection([PAYMENT_1, PAYMENT_1], byId),
    ).toThrow(ApiBadRequestException)
    expect(() =>
      validateAdmissionPaymentSelection(
        ['99999999-9999-4999-8999-999999999999'],
        byId,
      ),
    ).toThrow(NotFoundException)
    expect(() => validateAdmissionPaymentSelection([PAYMENT_2], byId)).toThrow(
      ApiBadRequestException,
    )
    expect(() => validateAdmissionPaymentSelection([PAYMENT_3], byId)).toThrow(
      ApiBadRequestException,
    )

    const valid = validateAdmissionPaymentSelection([PAYMENT_1], byId)
    expect(valid).toEqual([{ payment: verified, amountCents: 250_000_00n }])
  })

  it('picks PENDAFTARAN_PPDB over other PPDB inflow categories and builds balanced ADMISSION_IMPORT lines', () => {
    const now = new Date('2026-12-01T00:00:00.000Z')
    const categories: TransactionCategory[] = [
      {
        id: CAT_GEDUNG,
        fundId: FUND_PPDB,
        code: 'GEDUNG_PPDB',
        name: 'Biaya Gedung',
        direction: 'INFLOW',
        scope: 'GENERAL',
        coaAccountId: COA_4102,
        isActive: true,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: CAT_PPDB,
        fundId: FUND_PPDB,
        code: 'PENDAFTARAN_PPDB',
        name: 'Pendaftaran PPDB',
        direction: 'INFLOW',
        scope: 'GENERAL',
        coaAccountId: COA_4102,
        isActive: true,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]

    const picked = pickDefaultPpdbInflowCategory(categories, FUND_PPDB)
    expect(picked.id).toBe(CAT_PPDB)

    expect(() => pickDefaultPpdbInflowCategory([], FUND_PPDB)).toThrow(
      NotFoundException,
    )

    const payment = makePayment({ paymentId: PAYMENT_1, amount: 200000 })
    const lines = buildAdmissionImportJournalLines({
      cashCoaAccountId: COA_CASH,
      revenueCoaAccountId: COA_4102,
      ppdbFundId: FUND_PPDB,
      ppdbCategoryId: CAT_PPDB,
      payment,
      amountCents: 200_000_00n,
    })

    expect(lines).toEqual([
      {
        accountId: COA_CASH,
        fundId: FUND_PPDB,
        debitCents: 200_000_00n,
        creditCents: 0n,
        memo: 'PPDB-2026-001 - Calon Santri (Gelombang 1)',
      },
      {
        accountId: COA_4102,
        fundId: FUND_PPDB,
        categoryId: CAT_PPDB,
        debitCents: 0n,
        creditCents: 200_000_00n,
        memo: 'PPDB-2026-001 - Calon Santri (Gelombang 1)',
      },
    ])
  })

  it('rejects empty selection cleanly', () => {
    expect(() => validateAdmissionPaymentSelection([], new Map())).toThrow(
      BadRequestException,
    )
  })
})
