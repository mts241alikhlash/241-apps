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

export const EXTRACURRICULAR_GRADES: {
  value: ExtracurricularGrade
  label: string
}[] = [
  { value: 'A', label: 'Sangat baik' },
  { value: 'B', label: 'Baik' },
  { value: 'C', label: 'Cukup' },
  { value: 'D', label: 'Perlu bimbingan' },
]

export function toExtracurricularGrade(
  value: string,
): ExtracurricularGrade | null {
  return value === 'A' || value === 'B' || value === 'C' || value === 'D'
    ? value
    : null
}

export const extracurricularApi = {
  list: (semesterId?: string, options?: { mineOnly?: boolean }) =>
    api.get<ApiSingleResponse<ExtracurricularScoreSummary[]>>(
      '/extracurricular-scores',
      {
        params: { semesterId, mineOnly: options?.mineOnly ? true : undefined },
      },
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
