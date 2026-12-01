import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export type ScalePredicate = 'A' | 'B' | 'C' | 'D'

export interface ScaleBand {
  minScore: number
  letter: ScalePredicate
  label: string
}

export interface RaporFormatSettings {
  printPlace: string | null
  printDate: string | null
  conductScale: ScaleBand[]
}

export const raporFormatApi = {
  getSettings: () =>
    api.get<ApiSingleResponse<RaporFormatSettings>>(
      '/report-card-formats/settings',
    ),
  saveSettings: (settings: RaporFormatSettings) =>
    api.put<ApiSingleResponse<RaporFormatSettings>>(
      '/report-card-formats/settings',
      settings,
    ),
  downloadClassPdf: (classroomId: string, semesterId?: string) =>
    api.get<Blob>(`/report-card-formats/classrooms/${classroomId}/pdf`, {
      params: { semesterId },
      responseType: 'blob',
    }),
  downloadStudentPdf: (
    classroomId: string,
    enrollmentId: string,
    semesterId?: string,
  ) =>
    api.get<Blob>(
      `/report-card-formats/classrooms/${classroomId}/enrollments/${enrollmentId}/pdf`,
      { params: { semesterId }, responseType: 'blob' },
    ),
}
