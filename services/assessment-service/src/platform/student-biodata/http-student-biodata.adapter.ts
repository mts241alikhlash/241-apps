import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  IStudentBiodataPort,
  StudentBiodataSummary,
} from './student-biodata.port.js'

const URL_KEY = 'STUDENT_SERVICE_URL'
const CHUNK = 500

interface AddressRow {
  street: string
  rt: string
  rw: string
  village: string
  district: string
  city: string
  province: string
  postalCode: string
  isPrimary: boolean
}

interface AddressesForUser {
  userId: string
  addresses: AddressRow[]
}

function formatAddress(a: AddressRow): string {
  const rtRw = a.rt || a.rw ? `RT ${a.rt}/RW ${a.rw}` : ''
  return [
    a.street,
    rtRw,
    a.village,
    a.district,
    a.city,
    a.province,
    a.postalCode,
  ]
    .filter((part) => part && part.trim() !== '')
    .join(', ')
}

@Injectable()
export class HttpStudentBiodataAdapter extends IStudentBiodataPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async findAddressesByUserIds(
    userIds: string[],
  ): Promise<Map<string, string>> {
    const result = new Map<string, string>()
    for (let i = 0; i < userIds.length; i += CHUNK) {
      const data = await this.client.postData(
        'IDENTITY_SERVICE_URL',
        '/addresses/by-user-ids',
        { userIds: userIds.slice(i, i + CHUNK) },
      )
      if (!Array.isArray(data))
        return this.client.malformed('IDENTITY_SERVICE_URL')
      for (const entry of data as AddressesForUser[]) {
        const chosen =
          entry.addresses.find((a) => a.isPrimary) ?? entry.addresses[0]
        if (chosen) result.set(entry.userId, formatAddress(chosen))
      }
    }
    return result
  }

  async findByStudentIds(ids: string[]): Promise<StudentBiodataSummary[]> {
    const rows: StudentBiodataSummary[] = []
    for (let i = 0; i < ids.length; i += CHUNK) {
      const data = await this.client.postData(
        URL_KEY,
        '/students/biodata/by-ids',
        { ids: ids.slice(i, i + CHUNK) },
      )
      if (!Array.isArray(data)) return this.client.malformed(URL_KEY)
      rows.push(...(data as StudentBiodataSummary[]))
    }
    return rows
  }
}
