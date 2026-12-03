import type { ApiPaginatedResponse } from '@mts241alikhlash/web-shared/types/api'
import api from '@mts241alikhlash/web-shared/utils/api'

export interface StudentRef {
  id: string
  nis: string
  nisn: string
  user?: {
    profile?: { name?: string | null; gender?: string | null } | null
  } | null
}

export interface StudentRefQuery {
  classroomId?: string
  semesterId?: string
  limit?: number
}

export const studentApi = {
  getStudents: (params?: StudentRefQuery) =>
    api.get<ApiPaginatedResponse<StudentRef>>('/students', { params }),
}
