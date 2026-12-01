import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'
import api from '@mts241alikhlash/web-shared/utils/api'
import type { LayoutEntry } from '../layout/layoutRows'

export const subjectLayoutApi = {
  get: (gradeId: string) =>
    api.get<ApiSingleResponse<LayoutEntry[]>>(`/subject-layouts/${gradeId}`),
  save: (gradeId: string, entries: LayoutEntry[]) =>
    api.put<ApiSingleResponse<LayoutEntry[]>>(`/subject-layouts/${gradeId}`, {
      entries,
    }),
}
