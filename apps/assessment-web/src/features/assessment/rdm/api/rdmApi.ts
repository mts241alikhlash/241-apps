import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'
import api from '@mts241alikhlash/web-shared/utils/api'
import type {
  RdmAccount,
  RdmCandidatesResponse,
  RdmFillResponse,
  RdmImportPreview,
  RdmImportResponse,
  RdmPushResult,
  RdmPushStatusRow,
  RdmSetting,
  RdmWorkbookKind,
} from '../types'

export const rdmApi = {
  getCandidates: (teachingAssignmentId: string) =>
    api.get<ApiSingleResponse<RdmCandidatesResponse>>(
      '/assessment-items/rdm/candidates',
      { params: { teachingAssignmentId } },
    ),

  downloadWorkbook: (teachingAssignmentId: string, kind: RdmWorkbookKind) =>
    api.get<Blob>('/assessment-items/rdm/workbook', {
      params: { teachingAssignmentId, kind },
      responseType: 'blob',
    }),

  fillTemplate: (formData: FormData) =>
    api.post<ApiSingleResponse<RdmFillResponse>>(
      '/assessment-items/rdm/fill',
      formData,
    ),

  previewImport: (formData: FormData) =>
    api.post<ApiSingleResponse<RdmImportPreview>>(
      '/assessment-items/rdm/import/preview',
      formData,
    ),

  confirmImport: (formData: FormData) =>
    api.post<ApiSingleResponse<RdmImportResponse>>(
      '/assessment-items/rdm/import',
      formData,
    ),

  getSettings: () =>
    api.get<ApiSingleResponse<RdmSetting>>('/assessment-settings/rdm'),

  updateSettings: (payload: RdmSetting) =>
    api.put<ApiSingleResponse<RdmSetting>>('/assessment-settings/rdm', payload),

  getAccount: () =>
    api.get<ApiSingleResponse<RdmAccount>>('/assessment-items/rdm/account'),

  saveAccount: (payload: { username: string; password: string }) =>
    api.put<ApiSingleResponse<RdmAccount>>(
      '/assessment-items/rdm/account',
      payload,
    ),

  push: (teachingAssignmentId: string, confirmResend: boolean) =>
    api.post<ApiSingleResponse<RdmPushResult>>(
      `/assessment-items/rdm/push/${teachingAssignmentId}`,
      { confirmResend },
    ),

  pushAll: (semesterId: string, confirmResend: boolean) =>
    api.post<ApiSingleResponse<{ batchId: string }>>(
      '/assessment-items/rdm/push-all',
      { semesterId, confirmResend },
    ),

  pushStatus: (semesterId: string) =>
    api.get<ApiSingleResponse<RdmPushStatusRow[]>>(
      '/assessment-items/rdm/push-status',
      { params: { semesterId } },
    ),
}
