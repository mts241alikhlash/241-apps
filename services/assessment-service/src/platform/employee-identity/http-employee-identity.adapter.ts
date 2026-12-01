import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { IEmployeeIdentityReadPort } from './employee-identity.port.js'

const URL_KEY = 'HR_SERVICE_URL'

@Injectable()
export class HttpEmployeeIdentityAdapter extends IEmployeeIdentityReadPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async findEmployeeIdByUserId(userId: string): Promise<string | null> {
    const data = await this.client.getData(
      URL_KEY,
      `/employees/by-user/${encodeURIComponent(userId)}`,
    )
    const employeeId = field(data, 'employeeId')
    if (employeeId === null) return null
    if (typeof employeeId === 'string') return employeeId
    return this.client.malformed(URL_KEY)
  }

  async findNumbers(
    userId: string,
  ): Promise<{ nip: string | null; nuptk: string | null }> {
    const data = await this.client.getData(
      URL_KEY,
      `/employees/by-user/${encodeURIComponent(userId)}/numbers`,
    )
    const nip = field(data, 'nip')
    const nuptk = field(data, 'nuptk')
    return {
      nip: typeof nip === 'string' ? nip : null,
      nuptk: typeof nuptk === 'string' ? nuptk : null,
    }
  }

  async employeeExists(id: string): Promise<boolean> {
    const data = await this.client.getData(
      URL_KEY,
      `/employees/${encodeURIComponent(id)}/exists`,
    )
    const exists = field(data, 'exists')
    if (typeof exists === 'boolean') return exists
    return this.client.malformed(URL_KEY)
  }
}

function field(data: unknown, key: string): unknown {
  return data !== null && typeof data === 'object' && key in data
    ? (data as Record<string, unknown>)[key]
    : undefined
}
