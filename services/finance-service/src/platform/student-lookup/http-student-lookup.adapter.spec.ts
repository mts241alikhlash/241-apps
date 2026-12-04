import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpStudentLookupAdapter } from './http-student-lookup.adapter.js'

const USER_1 = '11111111-1111-4111-8111-111111111101'
const USER_2 = '11111111-1111-4111-8111-111111111102'
const STUDENT_1 = '22222222-2222-4222-8222-222222222201'
const STUDENT_2 = '22222222-2222-4222-8222-222222222202'
const GRADE_1 = '33333333-3333-4333-8333-333333333301'
const CLASSROOM_1 = '44444444-4444-4444-8444-444444444401'
const SEMESTER_1 = '55555555-5555-4555-8555-555555555501'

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
  return { adapter: new HttpStudentLookupAdapter(client), getData, postData }
}

describe('HttpStudentLookupAdapter', () => {
  it('searches students and resolves missing names via a single /profiles/batch call', async () => {
    const { adapter, getData, postData } = build(
      {
        '/students/internal/search': [
          {
            id: STUDENT_1,
            userId: USER_1,
            nis: '241001',
            nisn: '0011223344',
            status: 'ACTIVE',
            gradeId: GRADE_1,
            gradeName: 'Kelas VII',
            fullName: 'Ahmad Fauzi',
          },
          {
            id: STUDENT_2,
            userId: USER_2,
            nis: '241002',
            nisn: '0011223345',
            status: 'ACTIVE',
            gradeId: GRADE_1,
            gradeName: 'Kelas VII',
            fullName: null,
          },
        ],
      },
      {
        '/profiles/batch': [{ userId: USER_2, name: 'Siti Aminah' }],
      },
    )

    const result = await adapter.searchStudents({
      search: 'Ahmad',
      status: 'ACTIVE',
      gradeId: GRADE_1,
      classroomId: CLASSROOM_1,
      limit: 25,
    })

    expect(getData).toHaveBeenCalledWith(
      'STUDENT_SERVICE_URL',
      `/students/internal/search?search=Ahmad&status=ACTIVE&gradeId=${GRADE_1}&classroomId=${CLASSROOM_1}&limit=25`,
    )
    expect(postData).toHaveBeenCalledTimes(1)
    expect(postData).toHaveBeenCalledWith(
      'IDENTITY_SERVICE_URL',
      '/profiles/batch',
      { userIds: [USER_2] },
    )
    expect(result).toEqual([
      {
        id: STUDENT_1,
        userId: USER_1,
        nis: '241001',
        nisn: '0011223344',
        status: 'ACTIVE',
        gradeId: GRADE_1,
        gradeName: 'Kelas VII',
        fullName: 'Ahmad Fauzi',
      },
      {
        id: STUDENT_2,
        userId: USER_2,
        nis: '241002',
        nisn: '0011223345',
        status: 'ACTIVE',
        gradeId: GRADE_1,
        gradeName: 'Kelas VII',
        fullName: 'Siti Aminah',
      },
    ])
  })

  it('skips /profiles/batch when searchStudents already carries names', async () => {
    const { adapter, postData } = build({
      '/students/internal/search': [
        {
          id: STUDENT_1,
          userId: USER_1,
          nis: '241001',
          nisn: '0011223344',
          status: 'ACTIVE',
          gradeId: null,
          gradeName: null,
          fullName: 'Ahmad Fauzi',
        },
      ],
    })

    await expect(adapter.searchStudents()).resolves.toHaveLength(1)
    expect(postData).not.toHaveBeenCalled()
  })

  it('resolves studentId by userId and fails closed on malformed payload', async () => {
    const { adapter, getData } = build({
      '/students/by-user/': { studentId: STUDENT_1 },
    })

    await expect(adapter.findStudentIdByUserId(USER_1)).resolves.toBe(STUDENT_1)
    expect(getData).toHaveBeenCalledWith(
      'STUDENT_SERVICE_URL',
      `/students/by-user/${USER_1}`,
    )

    const empty = build({ '/students/by-user/': { studentId: null } })
    await expect(
      empty.adapter.findStudentIdByUserId(USER_1),
    ).resolves.toBeNull()

    const bad = build({ '/students/by-user/': { studentId: 123 } })
    await expect(bad.adapter.findStudentIdByUserId(USER_1)).rejects.toThrow(
      ServiceUnavailableException,
    )
  })

  it('lists students by ids and resolves names in a single /profiles/batch call', async () => {
    const { adapter, postData } = build(
      {},
      {
        '/students/by-ids': [
          { id: STUDENT_1, userId: USER_1, nis: '241001' },
          { id: STUDENT_2, userId: USER_2, nis: '241002' },
        ],
        '/profiles/batch': [
          { userId: USER_1, name: 'Ahmad Fauzi' },
          { userId: USER_2, name: 'Siti Aminah' },
        ],
      },
    )

    await expect(adapter.listByIds([])).resolves.toEqual([])
    expect(postData).not.toHaveBeenCalled()

    const refs = await adapter.listByIds([STUDENT_1, STUDENT_2, STUDENT_1])
    expect(postData).toHaveBeenNthCalledWith(
      1,
      'STUDENT_SERVICE_URL',
      '/students/by-ids',
      { ids: [STUDENT_1, STUDENT_2] },
    )
    expect(postData).toHaveBeenNthCalledWith(
      2,
      'IDENTITY_SERVICE_URL',
      '/profiles/batch',
      { userIds: [USER_1, USER_2] },
    )
    expect(refs).toEqual([
      { id: STUDENT_1, userId: USER_1, nis: '241001', fullName: 'Ahmad Fauzi' },
      { id: STUDENT_2, userId: USER_2, nis: '241002', fullName: 'Siti Aminah' },
    ])
  })

  it('chunks listByIds above 500 into batches of 500 and merges resolved profiles', async () => {
    const ids = Array.from(
      { length: 501 },
      (_, idx) =>
        `22222222-2222-4222-8222-${String(idx + 1).padStart(12, '0')}`,
    )
    const userIds = Array.from(
      { length: 501 },
      (_, idx) =>
        `11111111-1111-4111-8111-${String(idx + 1).padStart(12, '0')}`,
    )
    const postData = vi.fn(
      (_key: string, path: string, body: Record<string, unknown>) => {
        if (path === '/students/by-ids') {
          const reqIds = body.ids as string[]
          return Promise.resolve(
            reqIds.map((id) => {
              const idx = Number(id.slice(-12)) - 1
              return { id, userId: userIds[idx], nis: `241${idx}` }
            }),
          )
        }
        if (path === '/profiles/batch') {
          const reqUserIds = body.userIds as string[]
          return Promise.resolve(
            reqUserIds.map((userId) => ({
              userId,
              name: `Student ${Number(userId.slice(-12))}`,
            })),
          )
        }
        return Promise.resolve(undefined)
      },
    )
    const client = {
      getData: vi.fn(),
      postData,
      malformed: vi.fn(),
    } as unknown as ServiceClient
    const adapter = new HttpStudentLookupAdapter(client)

    const result = await adapter.listByIds(ids)

    const studentCalls = postData.mock.calls.filter(
      ([, path]) => path === '/students/by-ids',
    )
    const profileCalls = postData.mock.calls.filter(
      ([, path]) => path === '/profiles/batch',
    )
    expect(studentCalls).toHaveLength(2)
    expect((studentCalls[0]?.[2] as { ids: string[] }).ids).toHaveLength(500)
    expect((studentCalls[1]?.[2] as { ids: string[] }).ids).toHaveLength(1)
    expect(profileCalls).toHaveLength(3)
    expect(
      (profileCalls[0]?.[2] as { userIds: string[] }).userIds,
    ).toHaveLength(200)
    expect(
      (profileCalls[2]?.[2] as { userIds: string[] }).userIds,
    ).toHaveLength(101)
    expect(result).toHaveLength(501)
    expect(result[0]?.fullName).toBe('Student 1')
    expect(result[500]?.fullName).toBe('Student 501')
  })

  it('searches enrollments via POST /student-enrollments/search and resolves missing names', async () => {
    const { adapter, postData } = build(
      {},
      {
        '/student-enrollments/search': [
          {
            id: '66666666-6666-4666-8666-666666666601',
            studentId: STUDENT_1,
            classroomId: CLASSROOM_1,
            semesterId: SEMESTER_1,
            status: 'ACTIVE',
            studentUserId: USER_1,
            studentNis: '241001',
            studentNisn: '0011223344',
            studentName: null,
          },
        ],
        '/profiles/batch': [{ userId: USER_1, name: 'Ahmad Fauzi' }],
      },
    )

    const rows = await adapter.searchEnrollments({
      classroomId: CLASSROOM_1,
      semesterId: SEMESTER_1,
    })

    expect(postData).toHaveBeenNthCalledWith(
      1,
      'STUDENT_SERVICE_URL',
      '/student-enrollments/search',
      { classroomId: CLASSROOM_1, semesterId: SEMESTER_1 },
    )
    expect(postData).toHaveBeenNthCalledWith(
      2,
      'IDENTITY_SERVICE_URL',
      '/profiles/batch',
      { userIds: [USER_1] },
    )
    expect(rows[0]?.studentName).toBe('Ahmad Fauzi')

    await expect(adapter.searchEnrollments({})).rejects.toThrow(
      BadRequestException,
    )
  })

  it('fails closed with 503 on malformed student or profile payloads', async () => {
    const badSearch = build({ '/students/internal/search': 'not-array' })
    await expect(badSearch.adapter.searchStudents()).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badByIds = build({}, { '/students/by-ids': [{ id: 123 }] })
    await expect(badByIds.adapter.listByIds([STUDENT_1])).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badEnrollments = build(
      {},
      { '/student-enrollments/search': [{ id: 'e1' }] },
    )
    await expect(
      badEnrollments.adapter.searchEnrollments({ classroomId: CLASSROOM_1 }),
    ).rejects.toThrow(ServiceUnavailableException)

    const badProfiles = build(
      {},
      {
        '/students/by-ids': [{ id: STUDENT_1, userId: USER_1, nis: '241001' }],
        '/profiles/batch': 'not-array',
      },
    )
    await expect(badProfiles.adapter.listByIds([STUDENT_1])).rejects.toThrow(
      ServiceUnavailableException,
    )
  })
})
