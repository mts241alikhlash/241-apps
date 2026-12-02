import api from '@mts241alikhlash/web-shared/utils/api'
import type {
  ApiPaginatedResponse,
  ApiSingleResponse,
} from '@mts241alikhlash/web-shared/types/api'
import type {
  BulkGeneratePayload,
  BulkGenerateResult,
  GenerateRaporPayload,
  RaporData,
  RaporDetailData,
  RaporListMeta,
  RaporQueryParams,
  UpdateRaporPayload,
} from '../types'

export const raporApi = {
  getRapors: (params?: RaporQueryParams) => {
    return api.get<ApiPaginatedResponse<RaporData, RaporListMeta>>(
      '/student-report-cards',
      {
        params,
      },
    )
  },
  getMine: (params?: RaporQueryParams) => {
    return api.get<ApiPaginatedResponse<RaporData, RaporListMeta>>(
      '/student-report-cards/me',
      { params },
    )
  },

  getRaporById: (id: string) => {
    return api.get<ApiSingleResponse<RaporData>>(`/student-report-cards/${id}`)
  },
  getRaporDetail: (id: string) => {
    return api.get<ApiSingleResponse<RaporDetailData>>(
      `/student-report-cards/${id}/detail`,
    )
  },
  getMyRaporDetail: (id: string) => {
    return api.get<ApiSingleResponse<RaporDetailData>>(
      `/student-report-cards/me/${id}/detail`,
    )
  },
  generateRapor: (payload: GenerateRaporPayload) => {
    return api.post<ApiSingleResponse<RaporData>>(
      '/student-report-cards/generate',
      payload,
    )
  },
  bulkGenerateRapor: (payload: BulkGeneratePayload) => {
    return api.post<ApiSingleResponse<BulkGenerateResult>>(
      '/student-report-cards/generate/bulk',
      payload,
    )
  },
  updateRapor: (id: string, payload: UpdateRaporPayload) => {
    return api.patch<ApiSingleResponse<RaporData>>(
      `/student-report-cards/${id}`,
      payload,
    )
  },
  publishClass: (payload: BulkGeneratePayload) => {
    return api.post<
      ApiSingleResponse<{
        total: number
        published: number
        alreadyPublished: number
        withoutScores: number
      }>
    >('/student-report-cards/publish/bulk', payload)
  },
  unpublishClass: (payload: BulkGeneratePayload) => {
    return api.post<ApiSingleResponse<{ total: number; unpublished: number }>>(
      '/student-report-cards/unpublish/bulk',
      payload,
    )
  },
  publishRapor: (id: string) => {
    return api.patch<ApiSingleResponse<RaporData>>(
      `/student-report-cards/${id}/publish`,
    )
  },
  deleteRapor: (id: string) => {
    return api.delete(`/student-report-cards/${id}`)
  },
}
