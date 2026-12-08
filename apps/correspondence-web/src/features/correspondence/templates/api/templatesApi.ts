import type { components } from '@mts241alikhlash/correspondence-api'
import { correspondenceClient, unwrap } from '@/shared/api/clients'

export type LetterLayoutType = 'FORMAL_LETTER' | 'DECREE'
export type TemplateEntitySource =
  'NONE' | 'STUDENT' | 'EMPLOYEE' | 'EMPLOYEES_MULTI'

export type LetterCategory =
  components['schemas']['LetterCategoryWithSequenceResponseDto']
export type LetterCategoryBase =
  components['schemas']['LetterCategoryResponseDto']
export type CreateCategoryPayload =
  components['schemas']['CreateCategoryRequestDto']
export type UpdateCategoryPayload =
  components['schemas']['UpdateCategoryRequestDto']
export type SetCategorySequencePayload =
  components['schemas']['SetCategorySequenceRequestDto']
export type CategorySequenceResult =
  components['schemas']['CategorySequenceResponseDto']

export type DecreeDecision = components['schemas']['DecreeDecisionDto']
export type DecreeSections = components['schemas']['DecreeSectionsDto']
export type LetterTemplate = components['schemas']['LetterTemplateResponseDto']
export type CreateTemplatePayload =
  components['schemas']['CreateTemplateRequestDto']
export type UpdateTemplatePayload =
  components['schemas']['UpdateTemplateRequestDto']

export const templatesApi = {
  listCategories: (query?: { year?: number; includeInactive?: boolean }) =>
    unwrap(
      correspondenceClient.GET('/correspondence/categories', {
        params: { query },
      }),
    ),

  createCategory: (body: CreateCategoryPayload) =>
    unwrap(correspondenceClient.POST('/correspondence/categories', { body })),

  updateCategory: (id: string, body: UpdateCategoryPayload) =>
    unwrap(
      correspondenceClient.PATCH('/correspondence/categories/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  deleteCategory: (id: string) =>
    unwrap<void>(
      correspondenceClient.DELETE('/correspondence/categories/{id}', {
        params: { path: { id } },
      }),
    ),

  setCategorySequence: (id: string, body: SetCategorySequencePayload) =>
    unwrap(
      correspondenceClient.PUT('/correspondence/categories/{id}/sequence', {
        params: { path: { id } },
        body,
      }),
    ),

  listTemplates: (query?: {
    categoryId?: string
    layoutType?: LetterLayoutType
    includeInactive?: boolean
    search?: string
  }) =>
    unwrap(
      correspondenceClient.GET('/correspondence/templates', {
        params: { query },
      }),
    ),

  getTemplate: (id: string) =>
    unwrap(
      correspondenceClient.GET('/correspondence/templates/{id}', {
        params: { path: { id } },
      }),
    ),

  createTemplate: (body: CreateTemplatePayload) =>
    unwrap(correspondenceClient.POST('/correspondence/templates', { body })),

  updateTemplate: (id: string, body: UpdateTemplatePayload) =>
    unwrap(
      correspondenceClient.PATCH('/correspondence/templates/{id}', {
        params: { path: { id } },
        body,
      }),
    ),

  deleteTemplate: (id: string) =>
    unwrap<void>(
      correspondenceClient.DELETE('/correspondence/templates/{id}', {
        params: { path: { id } },
      }),
    ),

  duplicateTemplate: (id: string) =>
    unwrap(
      correspondenceClient.POST('/correspondence/templates/{id}/duplicate', {
        params: { path: { id } },
      }),
    ),
}
