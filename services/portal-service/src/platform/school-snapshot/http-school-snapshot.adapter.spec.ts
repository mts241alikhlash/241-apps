import { ConfigService } from '@nestjs/config'
import { ServiceUnavailableException } from '@nestjs/common'
import type { IProfileLookupPort } from '../profile-lookup/profile-lookup.port.js'
import { HttpSchoolSnapshotAdapter } from './http-school-snapshot.adapter.js'

const BASE_ENV = {
  IDENTITY_SERVICE_URL: 'http://identity.internal',
  ACADEMIC_SERVICE_URL: 'http://academic.internal',
  HR_SERVICE_URL: 'http://hr.internal',
  STUDENT_SERVICE_URL: 'http://student.internal',
  PROVISIONING_SERVICE_TOKEN: 'test-provisioning-token',
  SCHOOL_SNAPSHOT_TIMEOUT_MS: 3000,
  SCHOOL_SNAPSHOT_CACHE_TTL_MS: 300_000,
}

const IDENTITY_PAYLOAD = {
  name: 'MTs Persis 241 Al-Ikhlash',
  surname: 'Al-Ikhlash',
  status: 'PRIVATE' as const,
  typeName: 'MTs',
  email: 'info@mts241alikhlash.sch.id',
  phone: '0262-123456',
  website: 'https://mts241alikhlash.sch.id',
  nsm: '121232050001',
  npsn: '20278001',
  address: 'Jl. Raya Garut',
  latitude: -7.2,
  longitude: 107.9,
  addressParts: {
    street: 'Jl. Raya Garut',
    rt: '01',
    rw: '02',
    village: 'Sukawening',
    district: 'Sukawening',
    city: 'Kab. Garut',
    province: 'Jawa Barat',
    postalCode: '44184',
  },
  socialMedias: [
    {
      name: 'Instagram',
      baseUrl: 'https://instagram.com/',
      username: 'mts241alikhlash',
    },
  ],
}

const ACADEMIC_PAYLOAD = {
  academicYear: { name: '2026/2027' },
  curricula: ['Kurikulum Merdeka'],
  primaryCurriculumName: 'Kurikulum Merdeka',
  classroomCount: 6,
  classrooms: ['7A', '7B', '8A', '8B', '9A', '9B'],
  subjectCount: 18,
  grades: [
    {
      id: 'grade-7',
      name: 'Kelas 7',
      level: 7,
      curriculumName: 'Kurikulum Merdeka',
      subjectGroups: [
        {
          label: 'Umum & Utama',
          subjects: [{ code: 'PAI', name: 'Pendidikan Agama Islam' }],
        },
      ],
    },
  ],
  extracurriculars: [
    {
      id: 'ekskul-1',
      name: "Tahfidz Al-Qur'an",
      description: 'Hafalan Al-Quran',
    },
  ],
}

const HR_PAYLOAD = {
  totalEmployees: 30,
  teacherCount: 24,
  staffCount: 6,
  leadership: [
    {
      userId: '11111111-1111-4111-8111-111111111111',
      positionName: 'Kepala Madrasah',
    },
    {
      userId: '22222222-2222-4222-8222-222222222222',
      positionName: 'Wakil Kepala Kurikulum',
    },
    {
      userId: '11111111-1111-4111-8111-111111111111',
      positionName: 'Pembina Tahfidz',
    },
  ],
}

const STUDENT_PAYLOAD = {
  activeStudentCount: 188,
  graduatedStudentCount: 512,
}

function toUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.toString()
  return input.url
}

function envelope(data: unknown, status = 200): Response {
  return new Response(
    JSON.stringify({ statusCode: status, message: 'Success', data }),
    { status, headers: { 'content-type': 'application/json' } },
  )
}

function createAdapter(
  envOverrides: Record<string, unknown> = {},
  profileLookup?: IProfileLookupPort,
) {
  const env: Record<string, unknown> = { ...BASE_ENV, ...envOverrides }
  const configService = {
    get: <T>(key: string, defaultValue?: T): T =>
      (env[key] !== undefined ? env[key] : defaultValue) as T,
  } as unknown as ConfigService
  const lookup: IProfileLookupPort = profileLookup ?? {
    findByUserIds: vi.fn().mockResolvedValue([]),
  }
  return {
    adapter: new HttpSchoolSnapshotAdapter(configService, lookup),
    lookup,
  }
}

describe('HttpSchoolSnapshotAdapter', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.spyOn(globalThis, 'fetch').mockImplementation(fetchMock)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('resolves all 4 upstreams in parallel and maps leadership user names through IProfileLookupPort', async () => {
    const profileLookup: IProfileLookupPort = {
      findByUserIds: vi.fn().mockResolvedValue([
        {
          userId: '11111111-1111-4111-8111-111111111111',
          identifier: 'ustadz.ahmad',
          name: 'Ustadz Ahmad',
        },
        {
          userId: '22222222-2222-4222-8222-222222222222',
          identifier: 'ustadzah.aisyah',
          name: 'Ustadzah Aisyah',
        },
      ]),
    }

    fetchMock.mockImplementation((input) => {
      const url = toUrl(input)
      if (url === 'http://identity.internal/school-units/profile') {
        return Promise.resolve(envelope(IDENTITY_PAYLOAD))
      }
      if (url === 'http://academic.internal/academic-public/summary') {
        return Promise.resolve(envelope(ACADEMIC_PAYLOAD))
      }
      if (url === 'http://hr.internal/employees/public-summary') {
        return Promise.resolve(envelope(HR_PAYLOAD))
      }
      if (url === 'http://student.internal/students/public-summary') {
        return Promise.resolve(envelope(STUDENT_PAYLOAD))
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`))
    })

    const { adapter } = createAdapter({}, profileLookup)
    const snapshot = await adapter.getSnapshot()

    expect(fetchMock).toHaveBeenCalledTimes(4)
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.headers).toMatchObject({
        'x-provisioning-token': 'test-provisioning-token',
      })
      expect(init?.signal).toBeInstanceOf(AbortSignal)
    }
    expect(profileLookup.findByUserIds).toHaveBeenCalledTimes(1)
    expect(profileLookup.findByUserIds).toHaveBeenCalledWith([
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222',
    ])
    expect(snapshot.identity).toEqual(IDENTITY_PAYLOAD)
    expect(snapshot.academic).toEqual(ACADEMIC_PAYLOAD)
    expect(snapshot.student).toEqual(STUDENT_PAYLOAD)
    expect(snapshot.hr).toEqual({
      totalEmployees: 30,
      teacherCount: 24,
      staffCount: 6,
      leadership: [
        {
          userId: '11111111-1111-4111-8111-111111111111',
          name: 'Ustadz Ahmad',
          positionName: 'Kepala Madrasah',
        },
        {
          userId: '22222222-2222-4222-8222-222222222222',
          name: 'Ustadzah Aisyah',
          positionName: 'Wakil Kepala Kurikulum',
        },
        {
          userId: '11111111-1111-4111-8111-111111111111',
          name: 'Ustadz Ahmad',
          positionName: 'Pembina Tahfidz',
        },
      ],
    })
    expect(Number.isNaN(Date.parse(snapshot.syncedAt))).toBe(false)
  })

  it('returns null for unconfigured academic URL and failing student upstream without throwing', async () => {
    const profileLookup: IProfileLookupPort = {
      findByUserIds: vi
        .fn()
        .mockRejectedValue(
          new ServiceUnavailableException('identity lookup failed'),
        ),
    }

    fetchMock.mockImplementation((input) => {
      const url = toUrl(input)
      if (url === 'http://identity.internal/school-units/profile') {
        return Promise.resolve(envelope(IDENTITY_PAYLOAD))
      }
      if (url === 'http://hr.internal/employees/public-summary') {
        return Promise.resolve(envelope(HR_PAYLOAD))
      }
      if (url === 'http://student.internal/students/public-summary') {
        return Promise.resolve(
          new Response('Internal Server Error', { status: 500 }),
        )
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`))
    })

    const { adapter } = createAdapter(
      { ACADEMIC_SERVICE_URL: undefined },
      profileLookup,
    )
    const snapshot = await adapter.getSnapshot()

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(snapshot.identity).toEqual(IDENTITY_PAYLOAD)
    expect(snapshot.academic).toBeNull()
    expect(snapshot.student).toBeNull()
    expect(snapshot.hr).toEqual({
      totalEmployees: 30,
      teacherCount: 24,
      staffCount: 6,
      leadership: [
        {
          userId: '11111111-1111-4111-8111-111111111111',
          name: null,
          positionName: 'Kepala Madrasah',
        },
        {
          userId: '22222222-2222-4222-8222-222222222222',
          name: null,
          positionName: 'Wakil Kepala Kurikulum',
        },
        {
          userId: '11111111-1111-4111-8111-111111111111',
          name: null,
          positionName: 'Pembina Tahfidz',
        },
      ],
    })
  })

  it('handles student-service timeout and identity null data gracefully', async () => {
    fetchMock.mockImplementation((input) => {
      const url = toUrl(input)
      if (url === 'http://identity.internal/school-units/profile') {
        return Promise.resolve(envelope(null))
      }
      if (url === 'http://academic.internal/academic-public/summary') {
        return Promise.resolve(envelope(ACADEMIC_PAYLOAD))
      }
      if (url === 'http://hr.internal/employees/public-summary') {
        return Promise.resolve(
          envelope({
            totalEmployees: 5,
            teacherCount: 4,
            staffCount: 1,
            leadership: [],
          }),
        )
      }
      if (url === 'http://student.internal/students/public-summary') {
        return Promise.reject(new DOMException('Timed out', 'TimeoutError'))
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`))
    })

    const { adapter, lookup } = createAdapter()
    const snapshot = await adapter.getSnapshot()

    expect(lookup.findByUserIds).not.toHaveBeenCalled()
    expect(snapshot.identity).toBeNull()
    expect(snapshot.academic).toEqual(ACADEMIC_PAYLOAD)
    expect(snapshot.hr).toEqual({
      totalEmployees: 5,
      teacherCount: 4,
      staffCount: 1,
      leadership: [],
    })
    expect(snapshot.student).toBeNull()
  })

  it('caches within TTL and serves stale-if-error up to 1 hour when refresh fails', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-04T08:00:00.000Z'))

    fetchMock.mockImplementation((input) => {
      const url = toUrl(input)
      if (url === 'http://identity.internal/school-units/profile') {
        return Promise.resolve(envelope(IDENTITY_PAYLOAD))
      }
      if (url === 'http://academic.internal/academic-public/summary') {
        return Promise.resolve(envelope(ACADEMIC_PAYLOAD))
      }
      if (url === 'http://hr.internal/employees/public-summary') {
        return Promise.resolve(
          envelope({
            totalEmployees: 5,
            teacherCount: 4,
            staffCount: 1,
            leadership: [],
          }),
        )
      }
      if (url === 'http://student.internal/students/public-summary') {
        return Promise.resolve(envelope(STUDENT_PAYLOAD))
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`))
    })

    const { adapter } = createAdapter({ SCHOOL_SNAPSHOT_CACHE_TTL_MS: 300_000 })

    const first = await adapter.getSnapshot()
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(first.student).toEqual(STUDENT_PAYLOAD)

    vi.advanceTimersByTime(120_000)
    const cached = await adapter.getSnapshot()
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(cached).toEqual(first)

    vi.advanceTimersByTime(200_000)
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response('Down', { status: 503 })),
    )

    const stale = await adapter.getSnapshot()
    expect(fetchMock).toHaveBeenCalledTimes(8)
    expect(stale.identity).toEqual(IDENTITY_PAYLOAD)
    expect(stale.academic).toEqual(ACADEMIC_PAYLOAD)
    expect(stale.student).toEqual(STUDENT_PAYLOAD)

    vi.advanceTimersByTime(3_400_000)
    const expired = await adapter.getSnapshot()
    expect(expired.identity).toBeNull()
    expect(expired.academic).toBeNull()
    expect(expired.hr).toBeNull()
    expect(expired.student).toBeNull()
  })

  it('preserves stale resolved leader names and avoids caching degraded name: null when profileLookup transiently fails after TTL', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-04T08:00:00.000Z'))

    const findByUserIds = vi
      .fn()
      .mockResolvedValueOnce([
        {
          userId: '11111111-1111-4111-8111-111111111111',
          identifier: 'ustadz.ahmad',
          name: 'Ustadz Ahmad',
        },
        {
          userId: '22222222-2222-4222-8222-222222222222',
          identifier: 'ustadzah.aisyah',
          name: 'Ustadzah Aisyah',
        },
      ])
      .mockRejectedValueOnce(
        new ServiceUnavailableException('identity lookup timeout'),
      )
      .mockResolvedValueOnce([
        {
          userId: '11111111-1111-4111-8111-111111111111',
          identifier: 'ustadz.ahmad',
          name: 'Ustadz Ahmad Baru',
        },
        {
          userId: '22222222-2222-4222-8222-222222222222',
          identifier: 'ustadzah.aisyah',
          name: 'Ustadzah Aisyah',
        },
      ])

    fetchMock.mockImplementation((input) => {
      const url = toUrl(input)
      if (url === 'http://identity.internal/school-units/profile') {
        return Promise.resolve(envelope(IDENTITY_PAYLOAD))
      }
      if (url === 'http://academic.internal/academic-public/summary') {
        return Promise.resolve(envelope(ACADEMIC_PAYLOAD))
      }
      if (url === 'http://hr.internal/employees/public-summary') {
        return Promise.resolve(envelope(HR_PAYLOAD))
      }
      if (url === 'http://student.internal/students/public-summary') {
        return Promise.resolve(envelope(STUDENT_PAYLOAD))
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`))
    })

    const { adapter } = createAdapter(
      { SCHOOL_SNAPSHOT_CACHE_TTL_MS: 300_000 },
      { findByUserIds },
    )

    const warm = await adapter.getSnapshot()
    expect(warm.hr?.leadership[0]?.name).toBe('Ustadz Ahmad')
    expect(warm.hr?.leadership[1]?.name).toBe('Ustadzah Aisyah')

    vi.advanceTimersByTime(301_000)
    const duringOutage = await adapter.getSnapshot()
    expect(findByUserIds).toHaveBeenCalledTimes(2)
    expect(duringOutage.hr?.leadership[0]?.name).toBe('Ustadz Ahmad')
    expect(duringOutage.hr?.leadership[1]?.name).toBe('Ustadzah Aisyah')

    vi.advanceTimersByTime(1_000)
    const recovered = await adapter.getSnapshot()
    expect(findByUserIds).toHaveBeenCalledTimes(3)
    expect(recovered.hr?.leadership[0]?.name).toBe('Ustadz Ahmad Baru')
    expect(recovered.hr?.leadership[1]?.name).toBe('Ustadzah Aisyah')
  })
})
