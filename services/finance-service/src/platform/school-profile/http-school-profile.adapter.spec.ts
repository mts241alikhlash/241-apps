import { ServiceUnavailableException } from '@nestjs/common'
import type { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { HttpSchoolProfileAdapter } from './http-school-profile.adapter.js'

function build(response: unknown) {
  const getData = vi.fn().mockResolvedValue(response)
  const malformed = vi.fn((): never => {
    throw new ServiceUnavailableException('malformed')
  })
  const client = { getData, malformed } as unknown as ServiceClient
  return { adapter: new HttpSchoolProfileAdapter(client), getData }
}

describe('HttpSchoolProfileAdapter', () => {
  it('returns normalized school profile from identity-service', async () => {
    const { adapter, getData } = build({
      name: 'MTs Persis 241 Al-Ikhlash',
      email: 'info@mts241.sch.id',
      phone: '0262-123456',
      nsm: '121232050001',
      npsn: '20277777',
      address: 'Garut',
    })

    await expect(adapter.getProfile()).resolves.toEqual({
      name: 'MTs Persis 241 Al-Ikhlash',
      email: 'info@mts241.sch.id',
      phone: '0262-123456',
      nsm: '121232050001',
      npsn: '20277777',
      address: 'Garut',
    })
    expect(getData).toHaveBeenCalledWith(
      'IDENTITY_SERVICE_URL',
      '/school-units/profile',
    )
  })

  it('returns null when no school profile exists and fails closed on invalid payload', async () => {
    const empty = build(null)
    await expect(empty.adapter.getProfile()).resolves.toBeNull()

    const bad = build({ name: 123 })
    await expect(bad.adapter.getProfile()).rejects.toThrow(
      ServiceUnavailableException,
    )
  })
})
