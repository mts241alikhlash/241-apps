import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export interface CompetitionRef {
  id: string
  name: string
}

export interface AchievementPayload {
  enrollmentId: string
  semesterId: string
  name: string
  fieldId: string | null
  levelId: string | null
  rank: string | null
  achievedOn: string | null
}

export interface Achievement extends AchievementPayload {
  id: string
  fieldName: string | null
  levelName: string | null
}

export const achievementApi = {
  list: (semesterId: string) =>
    api.get<ApiSingleResponse<Achievement[]>>('/achievements', {
      params: { semesterId },
    }),
  create: (payload: AchievementPayload) => api.post('/achievements', payload),
  update: (id: string, payload: AchievementPayload) =>
    api.patch(`/achievements/${id}`, payload),
  remove: (id: string) => api.delete(`/achievements/${id}`),
  fields: () =>
    api.get<ApiSingleResponse<CompetitionRef[]>>('/competition-fields'),
  levels: () =>
    api.get<ApiSingleResponse<CompetitionRef[]>>('/competition-levels'),
}
