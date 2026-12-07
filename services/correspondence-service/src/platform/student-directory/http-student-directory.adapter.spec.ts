import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpStudentDirectoryAdapter } from './http-student-directory.adapter.js'

function createAdapter(response: unknown) {
  const getData = vi.fn().mockResolvedValue(response)
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = { getData, malformed } as unknown as ServiceClient
  return { adapter: new HttpStudentDirectoryAdapter(client), getData }
}

describe('HttpStudentDirectoryAdapter', () => {
  it('returns active student directory rows from student-service', async () => {
    const { adapter, getData } = createAdapter([
      {
        id: 'stu-1',
        userId: 'user-1',
        nis: '242507001',
        nisn: '0123456789',
        activeClassroomId: 'cls-1',
      },
      {
        id: 'stu-2',
        userId: 'user-2',
        nis: '242507002',
        nisn: '0123456790',
        activeClassroomId: null,
      },
    ])

    await expect(adapter.listActiveStudents()).resolves.toEqual([
      {
        id: 'stu-1',
        userId: 'user-1',
        nis: '242507001',
        nisn: '0123456789',
        activeClassroomId: 'cls-1',
      },
      {
        id: 'stu-2',
        userId: 'user-2',
        nis: '242507002',
        nisn: '0123456790',
        activeClassroomId: null,
      },
    ])
    expect(getData).toHaveBeenCalledWith(
      'STUDENT_SERVICE_URL',
      '/students/directory?status=ACTIVE',
    )
  })

  it('rejects non-array or malformed student rows', async () => {
    const nonArray = createAdapter('bad')
    await expect(nonArray.adapter.listActiveStudents()).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badRow = createAdapter([
      {
        id: 'stu-1',
        userId: 'user-1',
        nis: '123',
        nisn: 456,
        activeClassroomId: null,
      },
    ])
    await expect(badRow.adapter.listActiveStudents()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })
})
