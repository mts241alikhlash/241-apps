import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export type ExtracurricularGrade = 'A' | 'B' | 'C' | 'D'

export interface ExtracurricularScoreSummary {
  id: string
  name: string
  memberCount: number
  scoredCount: number
  canManage: boolean
}

export interface ExtracurricularScore {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  studentGender: string | null
  classroomCode: string | null
  gradeName: string | null
  grade: ExtracurricularGrade | null
  description: string | null
}

export const extracurricularApi = {
  list: (semesterId?: string) =>
    api.get<ApiSingleResponse<ExtracurricularScoreSummary[]>>(
      '/extracurricular-scores',
      { params: { semesterId } },
    ),
  scores: (id: string, semesterId?: string) =>
    api.get<ApiSingleResponse<ExtracurricularScore[]>>(
      `/extracurricular-scores/${id}`,
      { params: { semesterId } },
    ),
  save: (
    id: string,
    scores: Pick<
      ExtracurricularScore,
      'enrollmentId' | 'grade' | 'description'
    >[],
    semesterId?: string,
  ) =>
    api.put<ApiSingleResponse<ExtracurricularScore[]>>(
      `/extracurricular-scores/${id}`,
      { scores },
      { params: { semesterId } },
    ),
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
