import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpAdmissionLookupAdapter } from './http-admission-lookup.adapter.js'

const APP_1 = '11111111-1111-4111-8111-111111111101'
const USER_1 = '22222222-2222-4222-8222-222222222201'
const WAVE_1 = '33333333-3333-4333-8333-333333333301'
const GRADE_1 = '44444444-4444-4444-8444-444444444401'

function build(
  getResponses: Record<string, unknown> = {},
  postResponses: Record<string, unknown> = {},
) {
  const match = (responses: Record<string, unknown>, path: string) => {
    const hit = Object.entries(responses).find(([prefix]) =>
      path.startsWith(prefix),
    )
    return Promise.resolve(hit ? hit[1] : undefined)
  }
  const getData = vi.fn((_key: string, path: string) =>
    match(getResponses, path),
  )
  const postData = vi.fn((_key: string, path: string) =>
    match(postResponses, path),
  )
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = {
    getData,
    postData,
    malformed,
  } as unknown as ServiceClient
  return { adapter: new HttpAdmissionLookupAdapter(client), getData, postData }
}

describe('HttpAdmissionLookupAdapter', () => {
  it('lists applications with optional filters', async () => {
    const { adapter, getData } = build({
      '/admissions/internal/applications': [
        {
          id: APP_1,
          userId: USER_1,
          registrationNumber: 'PPDB-2026-001',
          fullName: 'Budi Santoso',
          status: 'ACCEPTED',
          waveId: WAVE_1,
          waveName: 'Gelombang 1',
          targetGradeId: GRADE_1,
        },
      ],
    })

    const rows = await adapter.listApplications({
      search: 'Budi',
      status: 'ACCEPTED',
      waveId: WAVE_1,
      limit: 20,
    })

    expect(getData).toHaveBeenCalledWith(
      'ADMISSION_SERVICE_URL',
      `/admissions/internal/applications?search=Budi&status=ACCEPTED&waveId=${WAVE_1}&limit=20`,
    )
    expect(rows).toEqual([
      {
        id: APP_1,
        userId: USER_1,
        registrationNumber: 'PPDB-2026-001',
        fullName: 'Budi Santoso',
        status: 'ACCEPTED',
        waveId: WAVE_1,
        waveName: 'Gelombang 1',
        targetGradeId: GRADE_1,
      },
    ])

    await expect(adapter.listApplications()).resolves.toHaveLength(1)
    expect(getData).toHaveBeenCalledWith(
      'ADMISSION_SERVICE_URL',
      '/admissions/internal/applications',
    )
  })

  it('looks up applications by userIds and returns [] for empty input', async () => {
    const { adapter, postData } = build(
      {},
      {
        '/admissions/internal/applications/by-users': [
          {
            id: APP_1,
            userId: USER_1,
            registrationNumber: 'PPDB-2026-001',
            fullName: 'Budi Santoso',
            status: 'ENROLLED',
            waveId: WAVE_1,
            waveName: null,
            targetGradeId: null,
          },
        ],
      },
    )

    await expect(adapter.findByUserIds([])).resolves.toEqual([])
    expect(postData).not.toHaveBeenCalled()

    const rows = await adapter.findByUserIds([USER_1, USER_1])
    expect(postData).toHaveBeenCalledWith(
      'ADMISSION_SERVICE_URL',
      '/admissions/internal/applications/by-users',
      { userIds: [USER_1] },
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]?.userId).toBe(USER_1)
  })

  it('fails closed with 503 on malformed payload', async () => {
    const badList = build({ '/admissions/internal/applications': 'not-array' })
    await expect(badList.adapter.listApplications()).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badRow = build(
      {},
      { '/admissions/internal/applications/by-users': [{ id: 123 }] },
    )
    await expect(badRow.adapter.findByUserIds([USER_1])).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badStatus = build({
      '/admissions/internal/applications': [
        {
          id: APP_1,
          userId: USER_1,
          registrationNumber: 'PPDB-2026-001',
          fullName: 'Budi Santoso',
          status: 'UNKNOWN_STATUS',
          waveId: WAVE_1,
          waveName: null,
          targetGradeId: null,
        },
      ],
    })
    await expect(badStatus.adapter.listApplications()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })

  it('chunks findByUserIds above 500 into batches of 500', async () => {
    const userIds = Array.from(
      { length: 501 },
      (_, idx) =>
        `22222222-2222-4222-8222-${String(idx + 1).padStart(12, '0')}`,
    )
    const postData = vi.fn(
      (_key: string, _path: string, body: { userIds: string[] }) =>
        Promise.resolve(
          body.userIds.map((userId) => ({
            id: `11111111-1111-4111-8111-${userId.slice(-12)}`,
            userId,
            registrationNumber: `PPDB-${Number(userId.slice(-12))}`,
            fullName: `Applicant ${Number(userId.slice(-12))}`,
            status: 'ACCEPTED',
            waveId: WAVE_1,
            waveName: 'Gelombang 1',
            targetGradeId: GRADE_1,
          })),
        ),
    )
    const client = {
      getData: vi.fn(),
      postData,
      malformed: vi.fn(),
    } as unknown as ServiceClient
    const adapter = new HttpAdmissionLookupAdapter(client)

    const rows = await adapter.findByUserIds(userIds)

    expect(postData).toHaveBeenCalledTimes(2)
    expect(postData.mock.calls[0]?.[2].userIds).toHaveLength(500)
    expect(postData.mock.calls[1]?.[2].userIds).toHaveLength(1)
    expect(rows).toHaveLength(501)
    expect(rows[500]?.registrationNumber).toBe('PPDB-501')
  })
})
