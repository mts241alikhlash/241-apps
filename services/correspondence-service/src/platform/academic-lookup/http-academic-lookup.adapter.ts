import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  isOptionalNumber,
  isOptionalString,
  isRecord,
  nullableNum,
  nullableStr,
} from '../shared/payload-guards.js'
import {
  type AcademicYearReadModel,
  type ClassroomReadModel,
  IAcademicLookupPort,
} from './academic-lookup.port.js'

const URL_KEY = 'ACADEMIC_SERVICE_URL'

@Injectable()
export class HttpAcademicLookupAdapter extends IAcademicLookupPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async getActiveAcademicYear(): Promise<AcademicYearReadModel | null> {
    const data = await this.client.getData(URL_KEY, '/academic-years/active')
    if (data === null) return null
    if (
      !isRecord(data) ||
      typeof data.id !== 'string' ||
      typeof data.name !== 'string'
    ) {
      return this.client.malformed(URL_KEY)
    }
    return { id: data.id, name: data.name }
  }

  async listClassroomsByAcademicYear(
    academicYearId: string,
  ): Promise<ClassroomReadModel[]> {
    const data = await this.client.getData(
      URL_KEY,
      `/classrooms/by-academic-year/${encodeURIComponent(academicYearId)}`,
    )
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.code !== 'string' ||
        !isOptionalString(row.name) ||
        !isOptionalNumber(row.gradeLevel) ||
        !isOptionalString(row.gradeName)
      ) {
        return this.client.malformed(URL_KEY)
      }
      return {
        id: row.id,
        code: row.code,
        name: nullableStr(row.name),
        gradeLevel: nullableNum(row.gradeLevel),
        gradeName: nullableStr(row.gradeName),
      }
    })
  }
}
