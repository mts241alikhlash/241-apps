import type { DecreeSections } from '../../../shared/domain/decree-sections.policy.js'
import type {
  LetterLayoutType,
  TemplateEntitySource,
} from '../../../shared/domain/enums.js'

export interface LetterTemplateRecord {
  id: string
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
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}
