import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

import type { LayoutEntry } from '../layout/layoutRows'

export type ScalePredicate = 'A' | 'B' | 'C' | 'D'

export interface SubjectLayoutResponse {
  entries: LayoutEntry[]
}

export interface ScaleBand {
  minScore: number
  letter: ScalePredicate
  label: string
}

export interface RaporFormatSettings {
  schoolAddress: string | null
  principalName: string | null
  principalNiat: string | null
  homeroomName: string | null
  homeroomNiat: string | null
  subjectScale: ScaleBand[]
  conductScale: ScaleBand[]
}

export const raporFormatApi = {
  getSettings: () =>
    api.get<ApiSingleResponse<RaporFormatSettings>>('/rapor-format/settings'),
  saveSettings: (settings: RaporFormatSettings) =>
    api.put<ApiSingleResponse<RaporFormatSettings>>(
      '/rapor-format/settings',
      settings,
    ),
  getLayout: (gradeId: string) =>
    api.get<ApiSingleResponse<SubjectLayoutResponse>>(
      `/rapor-format/grades/${gradeId}/subject-layout`,
    ),
  saveLayout: (gradeId: string, entries: LayoutEntry[]) =>
    api.put<ApiSingleResponse<SubjectLayoutResponse>>(
      `/rapor-format/grades/${gradeId}/subject-layout`,
      { entries },
    ),
  downloadClassPdf: (classroomId: string, semesterId?: string) =>
    api.get<Blob>(`/rapor-format/classrooms/${classroomId}/pdf`, {
      params: { semesterId },
      responseType: 'blob',
    }),
  downloadStudentPdf: (
    classroomId: string,
    enrollmentId: string,
    semesterId?: string,
  ) =>
    api.get<Blob>(
      `/rapor-format/classrooms/${classroomId}/enrollments/${enrollmentId}/pdf`,
      { params: { semesterId }, responseType: 'blob' },
    ),
}
