import {
  type CategorySequenceResult,
  type CreateCategoryPayload,
  type CreateTemplatePayload,
  type DecreeDecision,
  type DecreeSections,
  type LetterCategory,
  type LetterCategoryBase,
  type LetterLayoutType,
  type LetterTemplate,
  type SetCategorySequencePayload,
  type TemplateEntitySource,
  type UpdateCategoryPayload,
  type UpdateTemplatePayload,
  templatesApi,
} from '../api/templatesApi'

export type {
  CategorySequenceResult,
  CreateCategoryPayload,
  CreateTemplatePayload,
  DecreeDecision,
  DecreeSections,
  LetterCategory,
  LetterCategoryBase,
  LetterLayoutType,
  LetterTemplate,
  SetCategorySequencePayload,
  TemplateEntitySource,
  UpdateCategoryPayload,
  UpdateTemplatePayload,
}

export const templatesService = {
  listCategories: (query?: {
    year?: number
    includeInactive?: boolean
  }): Promise<LetterCategory[]> => templatesApi.listCategories(query),

  createCategory: (
    payload: CreateCategoryPayload,
  ): Promise<LetterCategoryBase> => templatesApi.createCategory(payload),

  updateCategory: (
    id: string,
    payload: UpdateCategoryPayload,
  ): Promise<LetterCategoryBase> => templatesApi.updateCategory(id, payload),

  deleteCategory: (id: string): Promise<void> =>
    templatesApi.deleteCategory(id),

  setCategorySequence: (
    id: string,
    payload: SetCategorySequencePayload,
  ): Promise<CategorySequenceResult> =>
    templatesApi.setCategorySequence(id, payload),

  listTemplates: (query?: {
    categoryId?: string
    layoutType?: LetterLayoutType
    includeInactive?: boolean
    search?: string
  }): Promise<LetterTemplate[]> => templatesApi.listTemplates(query),

  getTemplate: (id: string): Promise<LetterTemplate> =>
    templatesApi.getTemplate(id),

  createTemplate: (payload: CreateTemplatePayload): Promise<LetterTemplate> =>
    templatesApi.createTemplate(payload),

  updateTemplate: (
    id: string,
    payload: UpdateTemplatePayload,
  ): Promise<LetterTemplate> => templatesApi.updateTemplate(id, payload),

  deleteTemplate: (id: string): Promise<void> =>
    templatesApi.deleteTemplate(id),

  duplicateTemplate: (id: string): Promise<LetterTemplate> =>
    templatesApi.duplicateTemplate(id),
}
