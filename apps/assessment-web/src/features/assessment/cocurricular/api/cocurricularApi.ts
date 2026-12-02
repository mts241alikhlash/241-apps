import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export type CocurricularLevel = 'SB' | 'B' | 'C' | 'K'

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
  classrooms: (semesterId?: string) =>
    api.get<ApiSingleResponse<CocurricularClassroom[]>>(
      '/cocurricular-scores/classrooms',
      { params: { semesterId } },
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
}
