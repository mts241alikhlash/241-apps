import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  IAcademicLookupPort,
  type AcademicYearRef,
  type ClassroomListQuery,
  type ClassroomRef,
  type GradeRef,
  type SemesterRef,
} from './academic-lookup.port.js'

const URL_KEY = 'ACADEMIC_SERVICE_URL'

@Injectable()
export class HttpAcademicLookupAdapter extends IAcademicLookupPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async activeAcademicYear(): Promise<AcademicYearRef | null> {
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

  async listAcademicYears(): Promise<AcademicYearRef[]> {
    const data = await this.client.getData(URL_KEY, '/academic-years/list')
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.name !== 'string'
      ) {
        return this.client.malformed(URL_KEY)
      }
      return { id: row.id, name: row.name }
    })
  }

  async listSemesters(): Promise<SemesterRef[]> {
    const data = await this.client.getData(URL_KEY, '/semesters/list')
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.academicYearId !== 'string' ||
        typeof row.isActive !== 'boolean' ||
        typeof row.sequence !== 'number'
      ) {
        return this.client.malformed(URL_KEY)
      }
      return {
        id: row.id,
        academicYearId: row.academicYearId,
        academicYearName:
          typeof row.academicYearName === 'string'
            ? row.academicYearName
            : null,
        typeId: typeof row.typeId === 'string' ? row.typeId : null,
        typeName: typeof row.typeName === 'string' ? row.typeName : null,
        isActive: row.isActive,
        startDate: typeof row.startDate === 'string' ? row.startDate : null,
        endDate: typeof row.endDate === 'string' ? row.endDate : null,
        sequence: row.sequence,
      }
    })
  }

  async listGrades(): Promise<GradeRef[]> {
    const data = await this.client.getData(URL_KEY, '/grades/active')
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.level !== 'number' ||
        !isOptionalString(row.name)
      ) {
        return this.client.malformed(URL_KEY)
      }
      return {
        id: row.id,
        level: row.level,
        name: typeof row.name === 'string' ? row.name : null,
      }
    })
  }

  async listClassrooms(query?: ClassroomListQuery): Promise<ClassroomRef[]> {
    const params = new URLSearchParams()
    if (query?.academicYearId) {
      params.set('academicYearId', query.academicYearId)
    }
    if (query?.gradeId) {
      params.set('gradeId', query.gradeId)
    }
    const qs = params.toString()
    const path = qs ? `/classrooms/list?${qs}` : '/classrooms/list'
    const data = await this.client.getData(URL_KEY, path)
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.code !== 'string' ||
        !isOptionalString(row.name) ||
        typeof row.gradeId !== 'string' ||
        typeof row.academicYearId !== 'string' ||
        typeof row.capacity !== 'number' ||
        !isOptionalNumber(row.gradeLevel) ||
        !isOptionalString(row.gradeName)
      ) {
        return this.client.malformed(URL_KEY)
      }
      return {
        id: row.id,
        code: row.code,
        name: typeof row.name === 'string' ? row.name : null,
        gradeId: row.gradeId,
        academicYearId: row.academicYearId,
        capacity: row.capacity,
        gradeLevel: typeof row.gradeLevel === 'number' ? row.gradeLevel : null,
        gradeName: typeof row.gradeName === 'string' ? row.gradeName : null,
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

function isOptionalNumber(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'number'
}
