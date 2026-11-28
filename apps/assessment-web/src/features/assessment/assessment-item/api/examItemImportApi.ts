import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'
import api from '@mts241alikhlash/web-shared/utils/api'

export interface ExamImportRow {
  enrollmentId: string
  studentName: string | null
  score: number
}

export interface ExamImportPreview {
  examTitle: string
  itemName: string
  itemExists: boolean
  matched: ExamImportRow[]
  unmatched: ExamImportRow[]
}

export interface ExamImportResult {
  assessmentItemId: string
  examTitle: string
  applied: number
  unmatched: number
}

export const examItemImportApi = {
  async listTitles(teachingAssignmentId: string): Promise<string[]> {
    const res = await api.get<ApiSingleResponse<{ titles: string[] }>>(
      '/exam-item-imports/titles',
      { params: { teachingAssignmentId } },
    )
    return res.data.data.titles
  },

  async preview(
    teachingAssignmentId: string,
    examTitle: string,
  ): Promise<ExamImportPreview> {
    const res = await api.post<ApiSingleResponse<ExamImportPreview>>(
      '/exam-item-imports/preview',
      { teachingAssignmentId, examTitle },
    )
    return res.data.data
  },

  async apply(
    teachingAssignmentId: string,
    examTitle: string,
  ): Promise<ExamImportResult> {
    const res = await api.post<ApiSingleResponse<ExamImportResult>>(
      '/exam-item-imports/apply',
      { teachingAssignmentId, examTitle },
    )
    return res.data.data
  },
}
