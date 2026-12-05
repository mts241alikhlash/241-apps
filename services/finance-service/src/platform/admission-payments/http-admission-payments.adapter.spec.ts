import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpAdmissionPaymentsAdapter } from './http-admission-payments.adapter.js'

const PAYMENT_1 = '11111111-1111-4111-8111-111111111101'
const PAYMENT_2 = '11111111-1111-4111-8111-111111111102'
const APP_1 = '22222222-2222-4222-8222-222222222201'
const BANK_1 = '33333333-3333-4333-8333-333333333301'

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
  return { adapter: new HttpAdmissionPaymentsAdapter(client), getData }
}

describe('HttpAdmissionPaymentsAdapter', () => {
  it('lists admission payments with exact bankAccount fields and optional filters', async () => {
    const { adapter, getData } = build({
      '/admissions/internal/payments': [
        {
          paymentId: PAYMENT_1,
          applicationId: APP_1,
          registrationNumber: 'PPDB-2026-001',
          applicantName: 'Budi Santoso',
          waveName: 'Gelombang 1',
          amount: 250000,
          status: 'VERIFIED',
          transferDate: '2026-10-01T00:00:00.000Z',
          verifiedAt: '2026-10-02T08:30:00.000Z',
          bankAccount: {
            id: BANK_1,
            bankName: 'BSI',
            accountNumber: '7123456789',
            accountHolder: 'MTs Persis 241',
          },
        },
        {
          paymentId: PAYMENT_2,
          applicationId: APP_1,
          registrationNumber: 'PPDB-2026-002',
          applicantName: 'Nadia Putri',
          waveName: 'Gelombang 2',
          amount: 0,
          status: 'UNPAID',
          transferDate: null,
          verifiedAt: null,
          bankAccount: null,
        },
      ],
    })

    const filtered = await adapter.listPayments({
      statuses: ['VERIFIED', 'PENDING'],
      limit: 50,
    })

    expect(getData).toHaveBeenCalledWith(
      'ADMISSION_SERVICE_URL',
      '/admissions/internal/payments?statuses=VERIFIED%2CPENDING&limit=50',
    )
    expect(filtered).toEqual([
      {
        paymentId: PAYMENT_1,
        applicationId: APP_1,
        registrationNumber: 'PPDB-2026-001',
        applicantName: 'Budi Santoso',
        waveName: 'Gelombang 1',
        amount: 250000,
        status: 'VERIFIED',
        transferDate: '2026-10-01T00:00:00.000Z',
        verifiedAt: '2026-10-02T08:30:00.000Z',
        bankAccount: {
          id: BANK_1,
          bankName: 'BSI',
          accountNumber: '7123456789',
          accountHolder: 'MTs Persis 241',
        },
      },
      {
        paymentId: PAYMENT_2,
        applicationId: APP_1,
        registrationNumber: 'PPDB-2026-002',
        applicantName: 'Nadia Putri',
        waveName: 'Gelombang 2',
        amount: 0,
        status: 'UNPAID',
        transferDate: null,
        verifiedAt: null,
        bankAccount: null,
      },
    ])

    await expect(adapter.listPayments({ statuses: [] })).resolves.toHaveLength(
      2,
    )
    expect(getData).toHaveBeenLastCalledWith(
      'ADMISSION_SERVICE_URL',
      '/admissions/internal/payments',
    )
  })

  it('fails closed with 503 on non-array, wrong bankAccount shape, or invalid fields', async () => {
    const validRow = {
      paymentId: PAYMENT_1,
      applicationId: APP_1,
      registrationNumber: 'PPDB-2026-001',
      applicantName: 'Budi Santoso',
      waveName: 'Gelombang 1',
      amount: 250000,
      status: 'VERIFIED',
      transferDate: null,
      verifiedAt: null,
      bankAccount: null,
    }

    await expect(
      build({
        '/admissions/internal/payments': 'not-array',
      }).adapter.listPayments(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/admissions/internal/payments': [
          {
            ...validRow,
            bankAccount: { id: BANK_1, code: 'BSI', name: 'Bank Syariah' },
          },
        ],
      }).adapter.listPayments(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/admissions/internal/payments': [{ ...validRow, amount: '250000' }],
      }).adapter.listPayments(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/admissions/internal/payments': [{ ...validRow, status: 'UNKNOWN' }],
      }).adapter.listPayments(),
    ).rejects.toThrow(ServiceUnavailableException)

    await expect(
      build({
        '/admissions/internal/payments': [{ ...validRow, verifiedAt: 12345 }],
      }).adapter.listPayments(),
    ).rejects.toThrow(ServiceUnavailableException)
  })
})
