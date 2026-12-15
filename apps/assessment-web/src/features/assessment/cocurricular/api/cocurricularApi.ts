import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export type CocurricularLevel = 'SB' | 'B' | 'C' | 'K'

export const COCURRICULAR_LEVELS: {
  value: CocurricularLevel
  label: string
}[] = [
  { value: 'SB', label: 'Sangat Baik' },
  { value: 'B', label: 'Baik' },
  { value: 'C', label: 'Cukup' },
  { value: 'K', label: 'Perlu Bimbingan' },
]

export function toCocurricularLevel(value: string): CocurricularLevel | null {
  return value === 'SB' || value === 'B' || value === 'C' || value === 'K'
    ? value
    : null
}

export interface CocurricularClassroom {
  id: string
  code: string
  gradeId: string | null
  gradeName: string | null
  gradeLevel: number | null
  activityCount: number
  canManage: boolean
}

export interface CocurricularActivity {
  id: string
  dimension: string
  description: string
  canEdit: boolean
  submittedAt?: string | null
  hasUnsentChanges?: boolean
}

export interface CocurricularStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  studentGender: string | null
  levels: Record<string, CocurricularLevel>
}

export interface CocurricularDetail {
  classroomId: string
  semesterId: string
  canManage: boolean
  isLocked?: boolean
  activities: CocurricularActivity[]
  students: CocurricularStudent[]
}

export interface CocurricularDimension {
  group: string
  label: string
}

export const cocurricularApi = {
  dimensions: () =>
    api.get<ApiSingleResponse<CocurricularDimension[]>>(
      '/cocurricular-scores/dimensions',
    ),
  classrooms: (semesterId?: string, options?: { mineOnly?: boolean }) =>
    api.get<ApiSingleResponse<CocurricularClassroom[]>>(
      '/cocurricular-scores/classrooms',
      {
        params: { semesterId, mineOnly: options?.mineOnly ? true : undefined },
      },
    ),
  detail: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<CocurricularDetail>>(
      `/cocurricular-scores/classrooms/${classroomId}`,
      { params: { semesterId } },
    ),
  createActivity: (
    classroomId: string,
    body: { dimension: string; description: string },
    semesterId?: string,
  ) =>
    api.post<ApiSingleResponse<CocurricularDetail>>(
      `/cocurricular-scores/classrooms/${classroomId}/activities`,
      body,
      { params: { semesterId } },
    ),
  updateActivity: (
    id: string,
    body: { dimension?: string; description?: string },
  ) =>
    api.patch<ApiSingleResponse<CocurricularDetail>>(
      `/cocurricular-scores/activities/${id}`,
      body,
    ),
  deleteActivity: (id: string) =>
    api.delete<ApiSingleResponse<CocurricularDetail>>(
      `/cocurricular-scores/activities/${id}`,
    ),
  saveScores: (
    id: string,
    scores: { enrollmentId: string; level: CocurricularLevel | null }[],
  ) =>
    api.put<ApiSingleResponse<CocurricularDetail>>(
      `/cocurricular-scores/activities/${id}/scores`,
      { scores },
    ),
  submitActivity: (id: string) =>
    api.post<ApiSingleResponse<CocurricularDetail>>(
      `/cocurricular-scores/activities/${id}/submit`,
      {},
    ),
  submitClassroom: (classroomId: string, semesterId?: string) =>
    api.post<ApiSingleResponse<CocurricularDetail>>(
      `/cocurricular-scores/classrooms/${classroomId}/submit`,
      {},
      { params: { semesterId } },
    ),
}
