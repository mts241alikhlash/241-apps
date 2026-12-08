import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpSchoolProfileAdapter } from './http-school-profile.adapter.js'

function createAdapter(response: unknown) {
  const getData = vi.fn().mockResolvedValue(response)
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = { getData, malformed } as unknown as ServiceClient
  return { adapter: new HttpSchoolProfileAdapter(client), getData }
}

describe('HttpSchoolProfileAdapter', () => {
  it('normalizes school profile fields from identity-service', async () => {
    const { adapter, getData } = createAdapter({
      name: 'MTs Persis 241 Al-Ikhlash',
      email: 'info@mts241.sch.id',
      phone: '0262-123456',
      nsm: '121232050001',
      npsn: '20277777',
      address: 'Garut, Jawa Barat',
      website: 'https://mts241.sch.id',
    })

    await expect(adapter.getProfile()).resolves.toEqual({
      name: 'MTs Persis 241 Al-Ikhlash',
      email: 'info@mts241.sch.id',
      phone: '0262-123456',
      nsm: '121232050001',
      npsn: '20277777',
      address: 'Garut, Jawa Barat',
    })
    expect(getData).toHaveBeenCalledWith(
      'IDENTITY_SERVICE_URL',
      '/school-units/profile',
    )
  })

  it('returns null when school profile is null and rejects invalid payload', async () => {
    const empty = createAdapter(null)
    await expect(empty.adapter.getProfile()).resolves.toBeNull()

    const bad = createAdapter({ name: 123 })
    await expect(bad.adapter.getProfile()).rejects.toThrow(
      ServiceUnavailableException,
    )

    const badOptional = createAdapter({ name: 'MTs 241', phone: 999 })
    await expect(badOptional.adapter.getProfile()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })
})
