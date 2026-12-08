import {
  toFormData,
  unwrap,
  unwrapBlob,
  unwrapPage,
} from '@mts241alikhlash/web-shared/utils/service-client'
import { academicClient, examClient } from '@/shared/api/clients'
import type { TemplateFormat, TemplateOptions } from '../types'

export const examBankApi = {
  getScope: () => unwrap(examClient.GET('/exam-questions/scope')),

  getGrades: (query?: { limit?: number }) =>
    unwrapPage(academicClient.GET('/grades', { params: { query } })),

  uploadImage: (file: File) => {
    return unwrap(
      examClient.POST('/exam-files', {
        body: { file },
        bodySerializer: toFormData,
      }),
    )
  },

  getImage: (id: string) =>
    unwrapBlob(
      examClient.GET('/exam-files/{id}', {
        params: { path: { id } },
        parseAs: 'blob',
      }),
    ),

  downloadTemplate: (format: TemplateFormat, options?: TemplateOptions) =>
    unwrapBlob(
      examClient.GET('/exam-imports/template', {
        params: {
          query: { format, layout: options?.layout, ...options?.counts },
        },
        parseAs: 'blob',
      }),
    ),

  previewImport: (body: { file: File; packageId: string }) =>
    unwrap(
      examClient.POST('/exam-imports/preview', {
        body,
        bodySerializer: toFormData,
      }),
    ),

  importQuestions: (body: {
    file: File
    packageId: string
    confirmDuplicates?: boolean
  }) =>
    unwrap(
      examClient.POST('/exam-imports', { body, bodySerializer: toFormData }),
    ),
}
