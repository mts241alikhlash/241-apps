import { BadRequestException, Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  IStudentLookupPort,
  STUDENT_STATUS_FILTERS,
  type EnrollmentSearchQuery,
  type StudentEnrollmentRef,
  type StudentLookupRef,
  type StudentRef,
  type StudentSearchQuery,
  type StudentStatusFilter,
} from './student-lookup.port.js'

const STUDENT_URL_KEY = 'STUDENT_SERVICE_URL'
const IDENTITY_URL_KEY = 'IDENTITY_SERVICE_URL'
const STUDENT_BATCH_LIMIT = 500
const PROFILE_BATCH_LIMIT = 200
const STATUS_SET = new Set<string>(STUDENT_STATUS_FILTERS)

@Injectable()
export class HttpStudentLookupAdapter extends IStudentLookupPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async searchStudents(
    query?: StudentSearchQuery,
  ): Promise<StudentLookupRef[]> {
    const params = new URLSearchParams()
    if (query?.search) params.set('search', query.search)
    if (query?.status) params.set('status', query.status)
    if (query?.gradeId) params.set('gradeId', query.gradeId)
    if (query?.classroomId) params.set('classroomId', query.classroomId)
    if (query?.limit !== undefined) params.set('limit', String(query.limit))
    const qs = params.toString()
    const path = qs
      ? `/students/internal/search?${qs}`
      : '/students/internal/search'

    const data = await this.client.getData(STUDENT_URL_KEY, path)
    if (!Array.isArray(data)) return this.client.malformed(STUDENT_URL_KEY)

    const rows = (data as unknown[]).map((row) => this.parseStudentRow(row))
    const missingNameUserIds = rows
      .filter((row) => row.fullName === null)
      .map((row) => row.userId)
    const names = await this.resolveProfileNames(missingNameUserIds)

    return rows.map((row) => ({
      ...row,
      fullName: row.fullName ?? names.get(row.userId) ?? null,
    }))
  }

  async findStudentIdByUserId(userId: string): Promise<string | null> {
    const data = await this.client.getData(
      STUDENT_URL_KEY,
      `/students/by-user/${encodeURIComponent(userId)}`,
    )
    if (data === null || data === undefined) return null
    if (!isRecord(data) || !('studentId' in data)) {
      return this.client.malformed(STUDENT_URL_KEY)
    }
    if (data.studentId === null) return null
    if (typeof data.studentId === 'string') return data.studentId
    return this.client.malformed(STUDENT_URL_KEY)
  }

  async listByIds(ids: readonly string[]): Promise<StudentRef[]> {
    const uniqueIds = [...new Set(ids)]
    if (uniqueIds.length === 0) return []

    const rows: { id: string; userId: string; nis: string }[] = []
    for (let i = 0; i < uniqueIds.length; i += STUDENT_BATCH_LIMIT) {
      const batch = uniqueIds.slice(i, i + STUDENT_BATCH_LIMIT)
      const data = await this.client.postData(
        STUDENT_URL_KEY,
        '/students/by-ids',
        { ids: batch },
      )
      if (!Array.isArray(data)) return this.client.malformed(STUDENT_URL_KEY)

      for (const row of data as unknown[]) {
        if (
          !isRecord(row) ||
          typeof row.id !== 'string' ||
          typeof row.userId !== 'string' ||
          typeof row.nis !== 'string'
        ) {
          return this.client.malformed(STUDENT_URL_KEY)
        }
        rows.push({ id: row.id, userId: row.userId, nis: row.nis })
      }
    }

    const names = await this.resolveProfileNames(rows.map((r) => r.userId))
    return rows.map((row) => ({
      ...row,
      fullName: names.get(row.userId) ?? null,
    }))
  }

  async searchEnrollments(
    query: EnrollmentSearchQuery,
  ): Promise<StudentEnrollmentRef[]> {
    if (!query.studentId && !query.classroomId && !query.semesterId) {
      throw new BadRequestException(
        'At least one of studentId, classroomId or semesterId is required',
      )
    }

    const body = {
      ...(query.studentId !== undefined && { studentId: query.studentId }),
      ...(query.classroomId !== undefined && {
        classroomId: query.classroomId,
      }),
      ...(query.semesterId !== undefined && { semesterId: query.semesterId }),
      ...(query.limit !== undefined && { limit: query.limit }),
    }
    const data = await this.client.postData(
      STUDENT_URL_KEY,
      '/student-enrollments/search',
      body,
    )
    if (!Array.isArray(data)) return this.client.malformed(STUDENT_URL_KEY)

    const rows = (data as unknown[]).map((row) => this.parseEnrollmentRow(row))
    const missingNameUserIds = rows
      .filter(
        (row): row is StudentEnrollmentRef & { studentUserId: string } =>
          row.studentName === null && row.studentUserId !== null,
      )
      .map((row) => row.studentUserId)
    const names = await this.resolveProfileNames(missingNameUserIds)

    return rows.map((row) => ({
      ...row,
      studentName:
        row.studentName ??
        (row.studentUserId ? (names.get(row.studentUserId) ?? null) : null),
    }))
  }

  private parseStudentRow(row: unknown): StudentLookupRef {
    if (
      !isRecord(row) ||
      typeof row.id !== 'string' ||
      typeof row.userId !== 'string' ||
      typeof row.nis !== 'string' ||
      typeof row.nisn !== 'string' ||
      typeof row.status !== 'string' ||
      !STATUS_SET.has(row.status) ||
      !isOptionalString(row.gradeId) ||
      !isOptionalString(row.gradeName) ||
      !isOptionalString(row.fullName)
    ) {
      return this.client.malformed(STUDENT_URL_KEY)
    }
    return {
      id: row.id,
      userId: row.userId,
      nis: row.nis,
      nisn: row.nisn,
      status: row.status as StudentStatusFilter,
      gradeId: typeof row.gradeId === 'string' ? row.gradeId : null,
      gradeName: typeof row.gradeName === 'string' ? row.gradeName : null,
      fullName: typeof row.fullName === 'string' ? row.fullName : null,
    }
  }

  private parseEnrollmentRow(row: unknown): StudentEnrollmentRef {
    if (
      !isRecord(row) ||
      typeof row.id !== 'string' ||
      typeof row.studentId !== 'string' ||
      typeof row.classroomId !== 'string' ||
      typeof row.semesterId !== 'string' ||
      !isOptionalString(row.status) ||
      !isOptionalString(row.studentUserId) ||
      !isOptionalString(row.studentNis) ||
      !isOptionalString(row.studentNisn) ||
      !isOptionalString(row.studentName)
    ) {
      return this.client.malformed(STUDENT_URL_KEY)
    }
    return {
      id: row.id,
      studentId: row.studentId,
      classroomId: row.classroomId,
      semesterId: row.semesterId,
      status: typeof row.status === 'string' ? row.status : null,
      studentUserId:
        typeof row.studentUserId === 'string' ? row.studentUserId : null,
      studentNis: typeof row.studentNis === 'string' ? row.studentNis : null,
      studentNisn: typeof row.studentNisn === 'string' ? row.studentNisn : null,
      studentName: typeof row.studentName === 'string' ? row.studentName : null,
    }
  }

  private async resolveProfileNames(
    userIds: readonly string[],
  ): Promise<Map<string, string>> {
    const names = new Map<string, string>()
    const unique = [...new Set(userIds)]
    if (unique.length === 0) return names

    for (let i = 0; i < unique.length; i += PROFILE_BATCH_LIMIT) {
      const batch = unique.slice(i, i + PROFILE_BATCH_LIMIT)
      const data = await this.client.postData(
        IDENTITY_URL_KEY,
        '/profiles/batch',
        { userIds: batch },
      )
      if (!Array.isArray(data)) return this.client.malformed(IDENTITY_URL_KEY)
      for (const row of data as unknown[]) {
        if (
          !isRecord(row) ||
          typeof row.userId !== 'string' ||
          typeof row.name !== 'string'
        ) {
          return this.client.malformed(IDENTITY_URL_KEY)
        }
        names.set(row.userId, row.name)
      }
    }

    return names
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'string'
}
