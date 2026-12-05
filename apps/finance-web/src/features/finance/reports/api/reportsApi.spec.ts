import { describe, expect, it, vi, beforeEach } from 'vitest'

const unwrapSpy = vi.hoisted(() =>
  vi.fn(async (p: Promise<{ data?: { data?: unknown } }>) => {
    const res = await p
    return res.data?.data
  }),
)
const unwrapBlobSpy = vi.hoisted(() =>
  vi.fn(async (p: Promise<{ data?: Blob }>) => {
    const res = await p
    return res.data!
  }),
)

vi.mock('@mts241alikhlash/web-shared/utils/service-client', () => ({
  unwrap: unwrapSpy,
  unwrapBlob: unwrapBlobSpy,
}))

vi.mock('@/shared/api/clients', () => ({
  financeClient: {
    GET: vi.fn(),
  },
  identityClient: {
    GET: vi.fn(),
  },
}))

import { financeClient, identityClient } from '@/shared/api/clients'
import { reportsApi } from './reportsApi'

describe('reportsApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls unwrapBlob on /finance-reports/{reportType}/export with format=xlsx', async () => {
    const blob = new Blob(['xlsx-bytes'], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    vi.mocked(financeClient.GET).mockResolvedValue({
      data: blob,
      response: new Response(blob, { status: 200 }),
    })

    const result = await reportsApi.exportReport('cashbook', {
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
      cashAccountId: 'ca-1',
    })

    expect(financeClient.GET).toHaveBeenCalledWith(
      '/finance-reports/{reportType}/export',
      {
        params: {
          path: { reportType: 'cashbook' },
          query: {
            format: 'xlsx',
            fromDate: '2026-12-01',
            toDate: '2026-12-31',
            cashAccountId: 'ca-1',
          },
        },
        parseAs: 'blob',
      },
    )
    expect(unwrapBlobSpy).toHaveBeenCalledTimes(1)
    expect(result).toBe(blob)
  })

  it('fetches school unit letterhead from identity contract without extra permission parameters', async () => {
    const letterhead = {
      name: 'MTs Persis 241 Al-Ikhlash',
      address: 'Jl. Raya Garut No. 1',
      npsn: '20277777',
      nsm: '121232050001',
    }
    vi.mocked(identityClient.GET).mockResolvedValue({
      data: { data: letterhead },
      response: new Response(null, { status: 200 }),
    })

    const result = await reportsApi.getLetterhead()

    expect(identityClient.GET).toHaveBeenCalledWith('/school-units/letterhead')
    expect(unwrapSpy).toHaveBeenCalledTimes(1)
    expect(result).toEqual(letterhead)
  })

  it('fetches academic years and semesters from /finance-references endpoints', async () => {
    const years = [{ id: 'ay-1', name: '2026/2027' }]
    const semesters = [
      {
        id: 'sem-1',
        academicYearId: 'ay-1',
        academicYearName: '2026/2027',
        sequence: 1,
        typeId: 'type-1',
        typeName: 'Ganjil',
        startDate: '2026-07-13',
        endDate: '2026-12-19',
        isActive: true,
      },
    ]
    vi.mocked(financeClient.GET)
      .mockResolvedValueOnce({
        data: { data: years },
        response: new Response(null, { status: 200 }),
      })
      .mockResolvedValueOnce({
        data: { data: semesters },
        response: new Response(null, { status: 200 }),
      })

    const api = reportsApi as unknown as {
      listAcademicYears: () => Promise<typeof years>
      listSemesters: () => Promise<typeof semesters>
    }
    const yearsResult = await api.listAcademicYears()
    const semestersResult = await api.listSemesters()

    expect(financeClient.GET).toHaveBeenNthCalledWith(
      1,
      '/finance-references/academic-years',
    )
    expect(financeClient.GET).toHaveBeenNthCalledWith(
      2,
      '/finance-references/semesters',
    )
    expect(yearsResult).toEqual(years)
    expect(semestersResult).toEqual(semesters)
  })

  it('fetches Stage 2 arrears, student bills, savings recap, and savings card reports and exports xlsx via unwrapBlob', async () => {
    vi.mocked(financeClient.GET)
      .mockResolvedValueOnce({
        data: { data: { asOfDate: '2026-12-31', items: [], totals: {} } },
        response: new Response(null, { status: 200 }),
      })
      .mockResolvedValueOnce({
        data: { data: { asOfDate: '2026-12-31', bills: [] } },
        response: new Response(null, { status: 200 }),
      })
      .mockResolvedValueOnce({
        data: { data: { asOfDate: '2026-12-31', items: [], totals: {} } },
        response: new Response(null, { status: 200 }),
      })
      .mockResolvedValueOnce({
        data: { data: { userId: 'u-1', transactions: [] } },
        response: new Response(null, { status: 200 }),
      })

    const api = reportsApi as unknown as {
      getArrears: (q?: Record<string, unknown>) => Promise<unknown>
      getStudentBills: (
        userId: string,
        q?: Record<string, unknown>,
      ) => Promise<unknown>
      getSavingsRecap: (q?: Record<string, unknown>) => Promise<unknown>
      getSavingsCard: (
        userId: string,
        q?: Record<string, unknown>,
      ) => Promise<unknown>
    }

    await api.getArrears({ payerKind: 'STUDENT', fundId: 'fund-1' })
    await api.getStudentBills('u-1', { academicYearId: 'ay-1' })
    await api.getSavingsRecap({ asOfDate: '2026-12-31', isActive: true })
    await api.getSavingsCard('u-1', { asOfDate: '2026-12-31' })

    expect(financeClient.GET).toHaveBeenNthCalledWith(
      1,
      '/finance-reports/arrears',
      { params: { query: { payerKind: 'STUDENT', fundId: 'fund-1' } } },
    )
    expect(financeClient.GET).toHaveBeenNthCalledWith(
      2,
      '/finance-reports/student-bills/{userId}',
      {
        params: {
          path: { userId: 'u-1' },
          query: { academicYearId: 'ay-1' },
        },
      },
    )
    expect(financeClient.GET).toHaveBeenNthCalledWith(
      3,
      '/finance-reports/savings-recap',
      { params: { query: { asOfDate: '2026-12-31', isActive: true } } },
    )
    expect(financeClient.GET).toHaveBeenNthCalledWith(
      4,
      '/finance-reports/savings-card/{userId}',
      {
        params: {
          path: { userId: 'u-1' },
          query: { asOfDate: '2026-12-31' },
        },
      },
    )

    const arrearsBlob = new Blob(['arrears-xlsx'])
    const savingsBlob = new Blob(['savings-xlsx'])
    vi.mocked(financeClient.GET)
      .mockResolvedValueOnce({
        data: arrearsBlob,
        response: new Response(arrearsBlob, { status: 200 }),
      })
      .mockResolvedValueOnce({
        data: savingsBlob,
        response: new Response(savingsBlob, { status: 200 }),
      })

    const arrearsExport = await reportsApi.exportReport('arrears', {
      payerKind: 'STUDENT',
    })
    const savingsExport = await reportsApi.exportReport('savings-recap', {
      asOfDate: '2026-12-31',
    })

    expect(arrearsExport).toBe(arrearsBlob)
    expect(savingsExport).toBe(savingsBlob)
    expect(unwrapBlobSpy).toHaveBeenCalledTimes(2)
  })
})
