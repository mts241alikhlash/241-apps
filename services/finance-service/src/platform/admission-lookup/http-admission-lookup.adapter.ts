import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  IAdmissionLookupPort,
  type AdmissionApplicationRef,
  type AdmissionSearchQuery,
} from './admission-lookup.port.js'

const ADMISSION_URL_KEY = 'ADMISSION_SERVICE_URL'

@Injectable()
export class HttpAdmissionLookupAdapter extends IAdmissionLookupPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async listApplications(
    query?: AdmissionSearchQuery,
  ): Promise<AdmissionApplicationRef[]> {
    const params = new URLSearchParams()
    if (query?.search) params.set('search', query.search)
    if (query?.status) params.set('status', query.status)
    if (query?.waveId) params.set('waveId', query.waveId)
    if (query?.limit !== undefined) params.set('limit', String(query.limit))
    const qs = params.toString()
    const path = qs
      ? `/admissions/internal/applications?${qs}`
      : '/admissions/internal/applications'

    const data = await this.client.getData(ADMISSION_URL_KEY, path)
    return this.parseRows(data)
  }

  async findByUserIds(
    userIds: readonly string[],
  ): Promise<AdmissionApplicationRef[]> {
    const unique = [...new Set(userIds)]
    if (unique.length === 0) return []

    const data = await this.client.postData(
      ADMISSION_URL_KEY,
      '/admissions/internal/applications/by-users',
      { userIds: unique },
    )
    return this.parseRows(data)
  }

  private parseRows(data: unknown): AdmissionApplicationRef[] {
    if (!Array.isArray(data)) return this.client.malformed(ADMISSION_URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.userId !== 'string' ||
        typeof row.registrationNumber !== 'string' ||
        typeof row.fullName !== 'string' ||
        typeof row.status !== 'string' ||
        typeof row.waveId !== 'string' ||
        !isOptionalString(row.waveName) ||
        !isOptionalString(row.targetGradeId)
      ) {
        return this.client.malformed(ADMISSION_URL_KEY)
      }
      return {
        id: row.id,
        userId: row.userId,
        registrationNumber: row.registrationNumber,
        fullName: row.fullName,
        status: row.status,
        waveId: row.waveId,
        waveName: typeof row.waveName === 'string' ? row.waveName : null,
        targetGradeId:
          typeof row.targetGradeId === 'string' ? row.targetGradeId : null,
      }
    })
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'string'
}
