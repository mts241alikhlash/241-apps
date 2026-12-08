import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'
import api from '@mts241alikhlash/web-shared/utils/api'
import type {
  ExamAdjustments,
  ExamAdjustmentScope,
  ExamScore,
  ExamScoreQuery,
} from '../types'

export const examScoreApi = {
  getScores: (params?: ExamScoreQuery) =>
    api.get<{
      data: ExamScore[]
      total: number
      page: number
      limit: number
    }>('/exam-scores', { params }),
  getAdjustments: (params: ExamAdjustmentScope) =>
    api.get<ApiSingleResponse<ExamAdjustments>>('/exam-scores/adjustments', {
      params,
    }),
  saveAdjustments: (
    scope: ExamAdjustmentScope,
    scores: { studentId: string; adjustedScore: number | null }[],
  ) => api.put('/exam-scores/adjustments', { ...scope, scores }),
}
