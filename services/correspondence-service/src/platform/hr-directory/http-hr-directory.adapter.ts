import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  isOptionalString,
  isRecord,
  isStringArray,
  nullableStr,
} from '../shared/payload-guards.js'
import { type HrDirectoryItem, IHrDirectoryPort } from './hr-directory.port.js'

const URL_KEY = 'HR_SERVICE_URL'

@Injectable()
export class HttpHrDirectoryAdapter extends IHrDirectoryPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async listDirectory(): Promise<HrDirectoryItem[]> {
    const data = await this.client.getData(URL_KEY, '/employees/directory')
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.userId !== 'string' ||
        !isOptionalString(row.nip) ||
        !isStringArray(row.positions)
      ) {
        return this.client.malformed(URL_KEY)
      }
      return {
        id: row.id,
        userId: row.userId,
        nip: nullableStr(row.nip),
        positions: row.positions,
      }
    })
  }
}
