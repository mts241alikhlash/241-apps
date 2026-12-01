import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export interface ExtracurricularSchedule {
  dayOfWeek: number
  startTime: string
  endTime: string
  place: string | null
}

export interface Extracurricular {
  id: string
  name: string
  description: string | null
  supervisorEmployeeId: string | null
  schedules: (ExtracurricularSchedule & { id: string })[]
  memberCount: number
}

export interface ExtracurricularPayload {
  name: string
  description: string | null
  supervisorEmployeeId: string | null
  schedules: ExtracurricularSchedule[]
}

export const DAY_LABELS = [
  '',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Ahad',
] as const

export const extracurricularApi = {
  list: (semesterId: string) =>
    api.get<ApiSingleResponse<Extracurricular[]>>('/extracurriculars', {
      params: { semesterId },
    }),
  create: (payload: ExtracurricularPayload) =>
    api.post('/extracurriculars', payload),
  update: (id: string, payload: ExtracurricularPayload) =>
    api.patch(`/extracurriculars/${id}`, payload),
  remove: (id: string) => api.delete(`/extracurriculars/${id}`),
  members: (id: string, semesterId: string) =>
    api.get<ApiSingleResponse<string[]>>(`/extracurriculars/${id}/members`, {
      params: { semesterId },
    }),
  saveMembers: (id: string, semesterId: string, enrollmentIds: string[]) =>
    api.put<ApiSingleResponse<string[]>>(
      `/extracurriculars/${id}/members`,
      { enrollmentIds },
      { params: { semesterId } },
    ),
}
