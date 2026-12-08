import type { DecreeSections } from '../../../shared/domain/decree-sections.policy.js'
import type {
  LetterLayoutType,
  TemplateEntitySource,
} from '../../../shared/domain/enums.js'
import type { LetterTemplateRecord } from '../entities/letter-template.entity.js'

export interface FindLetterTemplatesFilter {
  categoryId?: string
  layoutType?: LetterLayoutType
  includeInactive?: boolean
  search?: string
}

export interface CreateLetterTemplateRepoInput {
  categoryId: string
  name: string
  layoutType: LetterLayoutType
  entitySource: TemplateEntitySource
  defaultSubject: string
  defaultAttachmentLabel: string
  showRecipientBlock: boolean
  defaultRecipientHtml: string | null
  showBasmalah: boolean
  showHijriDate: boolean
  showClosingMotto: boolean
  bodyHtml: string
  decreeSections: DecreeSections | null
  hasAppendix: boolean
  appendixTitle: string | null
  appendixHtml: string | null
  isActive: boolean
  createdById: string | null
  updatedById: string | null
}

export interface UpdateLetterTemplateRepoInput {
  categoryId?: string
  name?: string
  layoutType?: LetterLayoutType
  entitySource?: TemplateEntitySource
  defaultSubject?: string
  defaultAttachmentLabel?: string
  showRecipientBlock?: boolean
  defaultRecipientHtml?: string | null
  showBasmalah?: boolean
  showHijriDate?: boolean
  showClosingMotto?: boolean
  bodyHtml?: string
  decreeSections?: DecreeSections | null
  hasAppendix?: boolean
  appendixTitle?: string | null
  appendixHtml?: string | null
  isActive?: boolean
  updatedById?: string | null
}

export abstract class ILetterTemplateRepository {
  abstract findAll(
    filter?: FindLetterTemplatesFilter,
  ): Promise<LetterTemplateRecord[]>
  abstract findById(id: string): Promise<LetterTemplateRecord | null>
  abstract create(
    input: CreateLetterTemplateRepoInput,
  ): Promise<LetterTemplateRecord>
  abstract update(
    id: string,
    input: UpdateLetterTemplateRepoInput,
  ): Promise<LetterTemplateRecord>
  abstract softDelete(id: string): Promise<void>
}
