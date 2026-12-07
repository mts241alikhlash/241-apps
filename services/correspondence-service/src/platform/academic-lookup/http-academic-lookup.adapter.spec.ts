import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpAcademicLookupAdapter } from './http-academic-lookup.adapter.js'

function createAdapter(response: unknown) {
  const getData = vi.fn().mockResolvedValue(response)
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = { getData, malformed } as unknown as ServiceClient
  return { adapter: new HttpAcademicLookupAdapter(client), getData }
}

describe('HttpAcademicLookupAdapter', () => {
  it('returns active academic year or null and rejects malformed payloads', async () => {
    const ok = createAdapter({
      id: 'ay-1',
      name: '2026/2027',
      extra: 'ignored',
    })
    await expect(ok.adapter.getActiveAcademicYear()).resolves.toEqual({
      id: 'ay-1',
      name: '2026/2027',
    })
    expect(ok.getData).toHaveBeenCalledWith(
      'ACADEMIC_SERVICE_URL',
      '/academic-years/active',
    )

    const none = createAdapter(null)
    await expect(none.adapter.getActiveAcademicYear()).resolves.toBeNull()

    const bad = createAdapter({ id: 123, name: '2026/2027' })
    await expect(bad.adapter.getActiveAcademicYear()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })

  it('lists classrooms by academic year and rejects invalid arrays or rows', async () => {
    const ok = createAdapter([
      {
        id: 'cls-1',
        code: '7A',
        name: 'Kelas 7A',
        gradeLevel: 7,
        gradeName: 'Kelas VII',
      },
      {
        id: 'cls-2',
        code: '8B',
        name: null,
        gradeLevel: null,
        gradeName: null,
      },
    ])

    await expect(
      ok.adapter.listClassroomsByAcademicYear('ay-1'),
    ).resolves.toEqual([
      {
        id: 'cls-1',
        code: '7A',
        name: 'Kelas 7A',
        gradeLevel: 7,
        gradeName: 'Kelas VII',
      },
      {
        id: 'cls-2',
        code: '8B',
        name: null,
        gradeLevel: null,
        gradeName: null,
      },
    ])
    expect(ok.getData).toHaveBeenCalledWith(
      'ACADEMIC_SERVICE_URL',
      '/classrooms/by-academic-year/ay-1',
    )

    const nonArray = createAdapter({ data: [] })
    await expect(
      nonArray.adapter.listClassroomsByAcademicYear('ay-1'),
    ).rejects.toThrow(ServiceUnavailableException)

    const badRow = createAdapter([{ id: 'cls-1', code: 7 }])
    await expect(
      badRow.adapter.listClassroomsByAcademicYear('ay-1'),
    ).rejects.toThrow(ServiceUnavailableException)
  })
})
