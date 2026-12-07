import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  isOptionalString,
  isRecord,
  nullableStr,
} from '../shared/payload-guards.js'
import {
  ISchoolProfileLookupPort,
  type SchoolProfileReadModel,
} from './school-profile.port.js'

const URL_KEY = 'IDENTITY_SERVICE_URL'

@Injectable()
export class HttpSchoolProfileAdapter extends ISchoolProfileLookupPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async getProfile(): Promise<SchoolProfileReadModel | null> {
    const data = await this.client.getData(URL_KEY, '/school-units/profile')
    if (data === null) return null
    if (
      !isRecord(data) ||
      typeof data.name !== 'string' ||
      !isOptionalString(data.email) ||
      !isOptionalString(data.phone) ||
      !isOptionalString(data.nsm) ||
      !isOptionalString(data.npsn) ||
      !isOptionalString(data.address)
    ) {
      return this.client.malformed(URL_KEY)
    }

    return {
      name: data.name,
      email: nullableStr(data.email),
      phone: nullableStr(data.phone),
      nsm: nullableStr(data.nsm),
      npsn: nullableStr(data.npsn),
      address: nullableStr(data.address),
    }
  }
}
