import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpAcademicLookupAdapter } from './http-academic-lookup.adapter.js'

function build(responses: Record<string, unknown>) {
  const answer = (path: string) => {
    const hit = Object.entries(responses).find(([prefix]) =>
      path.startsWith(prefix),
    )
    return Promise.resolve(hit ? hit[1] : undefined)
  }
  const getData = vi.fn((_key: string, path: string) => answer(path))
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = { getData, malformed } as unknown as ServiceClient
  return { adapter: new HttpAcademicLookupAdapter(client), getData }
}

describe('HttpAcademicLookupAdapter', () => {
  it('returns active academic year or null', async () => {
    const { adapter, getData } = build({
      '/academic-years/active': { id: 'y1', name: '2026/2027' },
    })

    await expect(adapter.activeAcademicYear()).resolves.toEqual({
      id: 'y1',
      name: '2026/2027',
    })
    expect(getData).toHaveBeenCalledWith(
      'ACADEMIC_SERVICE_URL',
      '/academic-years/active',
    )

    const empty = build({ '/academic-years/active': null })
    await expect(empty.adapter.activeAcademicYear()).resolves.toBeNull()
  })

  it('returns academic years list and fails closed on malformed payload', async () => {
    const { adapter } = build({
      '/academic-years/list': [{ id: 'y1', name: '2026/2027' }],
    })
    await expect(adapter.listAcademicYears()).resolves.toEqual([
      { id: 'y1', name: '2026/2027' },
    ])

    const bad = build({ '/academic-years/list': [{ id: 123 }] })
    await expect(bad.adapter.listAcademicYears()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })

  it('returns semesters list and fails closed on malformed payload', async () => {
    const { adapter } = build({
      '/semesters/list': [
        {
          id: 's1',
          academicYearId: 'y1',
          academicYearName: '2026/2027',
          typeId: 't1',
          typeName: 'Ganjil',
          isActive: true,
          startDate: '2026-07-13',
          endDate: '2026-12-19',
          sequence: 1,
        },
      ],
    })
    await expect(adapter.listSemesters()).resolves.toEqual([
      {
        id: 's1',
        academicYearId: 'y1',
        academicYearName: '2026/2027',
        typeId: 't1',
        typeName: 'Ganjil',
        isActive: true,
        startDate: '2026-07-13',
        endDate: '2026-12-19',
        sequence: 1,
      },
    ])

    const bad = build({ '/semesters/list': 'not-an-array' })
    await expect(bad.adapter.listSemesters()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })

  it('returns active grades and fails closed on malformed payload', async () => {
    const { adapter, getData } = build({
      '/grades/active': [
        { id: 'g1', level: 7, name: 'Kelas VII' },
        { id: 'g2', level: 8, name: null },
      ],
    })

    await expect(adapter.listGrades()).resolves.toEqual([
      { id: 'g1', level: 7, name: 'Kelas VII' },
      { id: 'g2', level: 8, name: null },
    ])
    expect(getData).toHaveBeenCalledWith(
      'ACADEMIC_SERVICE_URL',
      '/grades/active',
    )

    const bad = build({ '/grades/active': [{ id: 'g1', level: 'seven' }] })
    await expect(bad.adapter.listGrades()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })

  it('lists classrooms with optional filters and fails closed on malformed payload', async () => {
    const { adapter, getData } = build({
      '/classrooms/list': [
        {
          id: 'c1',
          code: '7A',
          name: 'VII A',
          gradeId: 'g1',
          academicYearId: 'y1',
          capacity: 30,
          gradeLevel: 7,
          gradeName: 'Kelas VII',
        },
      ],
    })

    await expect(
      adapter.listClassrooms({ academicYearId: 'y1', gradeId: 'g1' }),
    ).resolves.toEqual([
      {
        id: 'c1',
        code: '7A',
        name: 'VII A',
        gradeId: 'g1',
        academicYearId: 'y1',
        capacity: 30,
        gradeLevel: 7,
        gradeName: 'Kelas VII',
      },
    ])
    expect(getData).toHaveBeenCalledWith(
      'ACADEMIC_SERVICE_URL',
      '/classrooms/list?academicYearId=y1&gradeId=g1',
    )

    await expect(adapter.listClassrooms()).resolves.toHaveLength(1)
    expect(getData).toHaveBeenCalledWith(
      'ACADEMIC_SERVICE_URL',
      '/classrooms/list',
    )

    const bad = build({ '/classrooms/list': [{ id: 'c1', code: 123 }] })
    await expect(bad.adapter.listClassrooms()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })
})
