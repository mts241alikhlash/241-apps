import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpHrDirectoryAdapter } from './http-hr-directory.adapter.js'

function createAdapter(response: unknown) {
  const getData = vi.fn().mockResolvedValue(response)
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = { getData, malformed } as unknown as ServiceClient
  return { adapter: new HttpHrDirectoryAdapter(client), getData }
}

describe('HttpHrDirectoryAdapter', () => {
  it('returns normalized employee directory rows from hr-service', async () => {
    const { adapter, getData } = createAdapter([
      {
        id: 'emp-1',
        userId: 'user-1',
        nip: '198001012005011001',
        positions: ['Kepala Madrasah', 'Guru'],
      },
      {
        id: 'emp-2',
        userId: 'user-2',
        nip: null,
        positions: [],
      },
    ])

    await expect(adapter.listDirectory()).resolves.toEqual([
      {
        id: 'emp-1',
        userId: 'user-1',
        nip: '198001012005011001',
        positions: ['Kepala Madrasah', 'Guru'],
      },
      {
        id: 'emp-2',
        userId: 'user-2',
        nip: null,
        positions: [],
      },
    ])
    expect(getData).toHaveBeenCalledWith(
      'HR_SERVICE_URL',
      '/employees/directory',
    )
  })

  it('rejects non-array or malformed directory rows', async () => {
    const nonArray = createAdapter(null)
    await expect(nonArray.adapter.listDirectory()).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badPositions = createAdapter([
      { id: 'emp-1', userId: 'user-1', nip: null, positions: ['Guru', 12] },
    ])
    await expect(badPositions.adapter.listDirectory()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })
})
