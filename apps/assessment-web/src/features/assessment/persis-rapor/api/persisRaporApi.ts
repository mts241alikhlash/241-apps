import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export type ScalePredicate = 'A' | 'B' | 'C' | 'D'

export interface ScaleBand {
  minScore: number
  letter: ScalePredicate
  label: string
}

export interface PersisRaporSettings {
  schoolAddress: string | null
  principalName: string | null
  principalNiat: string | null
  homeroomName: string | null
  homeroomNiat: string | null
  subjectScale: ScaleBand[]
  conductScale: ScaleBand[]
}

export const persisRaporApi = {
  getSettings: () =>
    api.get<ApiSingleResponse<PersisRaporSettings>>('/persis-rapor/settings'),
  saveSettings: (settings: PersisRaporSettings) =>
    api.put<ApiSingleResponse<PersisRaporSettings>>(
      '/persis-rapor/settings',
      settings,
    ),
  downloadClassPdf: (classroomId: string, semesterId?: string) =>
    api.get<Blob>(`/persis-rapor/classrooms/${classroomId}/pdf`, {
      params: { semesterId },
      responseType: 'blob',
    }),
  downloadStudentPdf: (
    classroomId: string,
    enrollmentId: string,
    semesterId?: string,
  ) =>
    api.get<Blob>(
      `/persis-rapor/classrooms/${classroomId}/enrollments/${enrollmentId}/pdf`,
      { params: { semesterId }, responseType: 'blob' },
    ),
}
