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

export interface StudentBiodata {
  birthPlace: string | null
  birthDate: string | null
  gender: string | null
  religion: string | null
  familyStatus: string | null
  childOrder: number | null
  address: string | null
  phone: string | null
  previousSchool: string | null
  admittedGrade: string | null
  admittedAt: string | null
  fatherName: string | null
  motherName: string | null
  parentAddress: string | null
  fatherJob: string | null
  motherJob: string | null
  guardianName: string | null
  guardianJob: string | null
  guardianAddress: string | null
}

export interface RaporIdentityData {
  classroomId: string
  students: { enrollmentId: string; biodata?: StudentBiodata }[]
}

export const raporFormatApi = {
  getIdentity: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<RaporIdentityData>>(
      `/report-card-formats/classrooms/${classroomId}/data`,
      { params: { semesterId, part: 'identitas' } },
    ),
  getSettings: () =>
    api.get<ApiSingleResponse<RaporFormatSettings>>(
      '/report-card-formats/settings',
    ),
  saveSettings: (settings: RaporFormatSettings) =>
    api.put<ApiSingleResponse<RaporFormatSettings>>(
      '/report-card-formats/settings',
      settings,
    ),
  downloadClassPdf: (
    classroomId: string,
    semesterId?: string,
    part?: 'nilai' | 'rapor' | 'rekap' | 'identitas' | 'sampul',
  ) =>
    api.get<Blob>(`/report-card-formats/classrooms/${classroomId}/pdf`, {
      params: { semesterId, part },
      responseType: 'blob',
    }),
  downloadStudentPdf: (
    classroomId: string,
    enrollmentId: string,
    semesterId?: string,
    part?: 'nilai' | 'rapor' | 'rekap' | 'identitas' | 'sampul',
  ) =>
    api.get<Blob>(
      `/report-card-formats/classrooms/${classroomId}/enrollments/${enrollmentId}/pdf`,
      { params: { semesterId, part }, responseType: 'blob' },
    ),
}
