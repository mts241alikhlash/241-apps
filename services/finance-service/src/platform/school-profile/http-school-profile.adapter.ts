import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  ISchoolProfilePort,
  type SchoolProfile,
} from './school-profile.port.js'

const URL_KEY = 'IDENTITY_SERVICE_URL'

@Injectable()
export class HttpSchoolProfileAdapter extends ISchoolProfilePort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async getProfile(): Promise<SchoolProfile | null> {
    const data = await this.client.getData(URL_KEY, '/school-units/profile')
    if (data === null) return null
    if (!isRecord(data) || typeof data.name !== 'string') {
      return this.client.malformed(URL_KEY)
    }
    return {
      name: data.name,
      email: typeof data.email === 'string' ? data.email : null,
      phone: typeof data.phone === 'string' ? data.phone : null,
      nsm: typeof data.nsm === 'string' ? data.nsm : null,
      npsn: typeof data.npsn === 'string' ? data.npsn : null,
      address: typeof data.address === 'string' ? data.address : null,
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}
