import { ServiceUnavailableException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpProfileBatchAdapter } from './http-profile-batch.adapter.js'

function createAdapter(postDataImpl: ReturnType<typeof vi.fn>, ttlMs?: number) {
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = {
    postData: postDataImpl,
    malformed,
  } as unknown as ServiceClient
  const config =
    ttlMs === undefined
      ? undefined
      : ({
          get: vi.fn((key: string, fallback: unknown) =>
            key === 'PROFILE_LOOKUP_CACHE_TTL_MS' ? ttlMs : fallback,
          ),
        } as unknown as ConfigService)

  return {
    adapter: new HttpProfileBatchAdapter(client, config),
    postData: postDataImpl,
  }
}

describe('HttpProfileBatchAdapter', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns empty array without calling identity-service when userIds is empty', async () => {
    const postData = vi.fn()
    const { adapter } = createAdapter(postData)

    await expect(adapter.findByUserIds([])).resolves.toEqual([])
    expect(postData).not.toHaveBeenCalled()
  })

  it('deduplicates ids, chunks at 200, and strips sensitive PII fields', async () => {
    const ids = Array.from({ length: 205 }, (_, i) => `user-${i}`)
    const postData = vi
      .fn()
      .mockResolvedValueOnce(
        ids.slice(0, 200).map((userId) => ({
          userId,
          name: `Nama ${userId}`,
          gender: 'MALE',
          birthPlace: 'Garut',
          birthDate: '2010-05-01T00:00:00.000Z',
          nik: '3205010101100001',
          noKk: '3205010101100002',
          npwp: '1234567890',
          phone: '08123456789',
          email: 'secret@example.com',
        })),
      )
      .mockResolvedValueOnce(
        ids.slice(200).map((userId) => ({
          userId,
          name: `Nama ${userId}`,
          gender: 'FEMALE',
          birthPlace: null,
          birthDate: null,
          nik: '3205010101109999',
        })),
      )

    const { adapter } = createAdapter(postData)
    const result = await adapter.findByUserIds([...ids, 'user-0', 'user-1'])

    expect(postData).toHaveBeenCalledTimes(2)
    expect(postData).toHaveBeenNthCalledWith(
      1,
      'IDENTITY_SERVICE_URL',
      '/profiles/batch',
      { userIds: ids.slice(0, 200) },
    )
    expect(postData).toHaveBeenNthCalledWith(
      2,
      'IDENTITY_SERVICE_URL',
      '/profiles/batch',
      { userIds: ids.slice(200) },
    )
    expect(result).toHaveLength(205)
    expect(result[0]).toEqual({
      userId: 'user-0',
      name: 'Nama user-0',
      gender: 'MALE',
      birthPlace: 'Garut',
      birthDate: '2010-05-01T00:00:00.000Z',
    })
    for (const field of ['nik', 'noKk', 'npwp', 'phone', 'email']) {
      expect(result[0]).not.toHaveProperty(field)
    }
  })

  it('caches hits and null misses for 60s TTL and sweeps expired entries', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-07T00:00:00.000Z'))

    const postData = vi
      .fn()
      .mockResolvedValueOnce([
        {
          userId: 'u-1',
          name: 'Ahmad',
          gender: 'MALE',
          birthPlace: 'Bandung',
          birthDate: '2000-01-01T00:00:00.000Z',
        },
      ])
      .mockResolvedValueOnce([
        {
          userId: 'u-1',
          name: 'Ahmad Updated',
          gender: 'MALE',
          birthPlace: 'Bandung',
          birthDate: '2000-01-01T00:00:00.000Z',
        },
      ])

    const { adapter } = createAdapter(postData)

    await expect(adapter.findByUserIds(['u-1', 'u-missing'])).resolves.toEqual([
      {
        userId: 'u-1',
        name: 'Ahmad',
        gender: 'MALE',
        birthPlace: 'Bandung',
        birthDate: '2000-01-01T00:00:00.000Z',
      },
    ])
    expect(postData).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(59_000)
    await expect(adapter.findByUserIds(['u-1', 'u-missing'])).resolves.toEqual([
      {
        userId: 'u-1',
        name: 'Ahmad',
        gender: 'MALE',
        birthPlace: 'Bandung',
        birthDate: '2000-01-01T00:00:00.000Z',
      },
    ])
    expect(postData).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1_000)
    await expect(adapter.findByUserIds(['u-1'])).resolves.toEqual([
      {
        userId: 'u-1',
        name: 'Ahmad Updated',
        gender: 'MALE',
        birthPlace: 'Bandung',
        birthDate: '2000-01-01T00:00:00.000Z',
      },
    ])
    expect(postData).toHaveBeenCalledTimes(2)
  })

  it('disables caching when PROFILE_LOOKUP_CACHE_TTL_MS is 0', async () => {
    const postData = vi.fn().mockResolvedValue([
      {
        userId: 'u-1',
        name: 'Ahmad',
        gender: 'MALE',
        birthPlace: 'Bandung',
        birthDate: '2000-01-01T00:00:00.000Z',
      },
    ])
    const { adapter } = createAdapter(postData, 0)

    await adapter.findByUserIds(['u-1'])
    await adapter.findByUserIds(['u-1'])

    expect(postData).toHaveBeenCalledTimes(2)
  })

  it('rejects malformed batch response payloads', async () => {
    const nonArray = createAdapter(vi.fn().mockResolvedValue({ items: [] }))
    await expect(nonArray.adapter.findByUserIds(['u-1'])).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badRow = createAdapter(
      vi.fn().mockResolvedValue([{ userId: 'u-1', name: 123 }]),
    )
    await expect(badRow.adapter.findByUserIds(['u-1'])).rejects.toThrow(
      ServiceUnavailableException,
    )
  })
})
