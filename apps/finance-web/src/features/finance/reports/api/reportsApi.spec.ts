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
})
