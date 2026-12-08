import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import type { DecreeSections } from '../../../shared/domain/decree-sections.policy.js'
import type {
  LetterLayoutType,
  OutgoingLetterMode,
  OutgoingLetterStatus,
} from '../../../shared/domain/enums.js'
import type {
  LetterheadSnapshot,
  OutgoingLetterRecord,
  OutgoingLetterSortField,
  SignerSnapshot,
  SortOrder,
} from '../entities/outgoing-letter.entity.js'

export interface FindOutgoingLettersFilter {
  page: number
  limit: number
  year?: number
  categoryId?: string
  status?: OutgoingLetterStatus
  search?: string
  sortBy: OutgoingLetterSortField
  sortOrder: SortOrder
}

export interface OutgoingLetterNumberingConfig {
  pattern: string
  padding: number
  institutionCode: string
  categoryCode: string
}

export interface CreateOutgoingLetterRepoInput {
  categoryId: string
  templateId: string | null
  mode: OutgoingLetterMode
  layoutType: LetterLayoutType
  letterYear: number
  letterDate: Date
  hijriDateText: string | null
  city: string
  subject: string
  recipientSummary: string | null
  attachmentLabel: string
  showRecipientBlock: boolean
  recipientHtml: string | null
  showBasmalah: boolean
  showHijriDate: boolean
  showClosingMotto: boolean
  bodyHtml: string | null
  decreeSections: DecreeSections | null
  hasAppendix: boolean
  appendixTitle: string | null
  appendixHtml: string | null
  signerId: string | null
  useDigitalSignature: boolean
  useDigitalStamp: boolean
  subjectEntityType: string | null
  subjectEntityId: string | null
  notes: string | null
  createdById: string
  updatedById: string | null
}

export interface CreateAndIssueOutgoingLetterRepoInput extends CreateOutgoingLetterRepoInput {
  letterheadSnapshot: LetterheadSnapshot
  signerSnapshot: SignerSnapshot | null
  issuedAt: Date
  issuedById: string
  numbering: OutgoingLetterNumberingConfig
}

export interface ReserveOutgoingLetterRepoInput {
  categoryId: string
  mode: OutgoingLetterMode
  layoutType: LetterLayoutType
  letterYear: number
  letterDate: Date
  hijriDateText: string | null
  city: string
  subject: string
  recipientSummary: string | null
  notes: string | null
  createdById: string
  numbering: OutgoingLetterNumberingConfig
}

export interface UpdateOutgoingLetterRepoInput {
  categoryId?: string
  templateId?: string | null
  mode?: OutgoingLetterMode
  layoutType?: LetterLayoutType
  letterYear?: number
  letterDate?: Date
  hijriDateText?: string | null
  city?: string
  subject?: string
  recipientSummary?: string | null
  attachmentLabel?: string
  showRecipientBlock?: boolean
  recipientHtml?: string | null
  showBasmalah?: boolean
  showHijriDate?: boolean
  showClosingMotto?: boolean
  bodyHtml?: string | null
  decreeSections?: DecreeSections | null
  hasAppendix?: boolean
  appendixTitle?: string | null
  appendixHtml?: string | null
  signerId?: string | null
  useDigitalSignature?: boolean
  useDigitalStamp?: boolean
  subjectEntityType?: string | null
  subjectEntityId?: string | null
  notes?: string | null
  updatedById: string
}

export interface IssueOutgoingLetterRepoInput {
  expectedUpdatedAt: Date
  subject: string
  letterheadSnapshot: LetterheadSnapshot
  signerSnapshot: SignerSnapshot | null
  issuedAt: Date
  issuedById: string
  numbering: OutgoingLetterNumberingConfig
}

export interface MarkVoidOutgoingLetterRepoInput {
  voidReason: string
  voidedAt: Date
  voidedById: string
}

export interface SetOutgoingArchiveFileRepoInput {
  storageKey: string
  originalName: string
  mimeType: string
  sizeBytes: number
  updatedById: string
}

export interface OutgoingLetterYearStatusCounts {
  issued: number
  draft: number
  reserved: number
}

export abstract class IOutgoingLetterRepository {
  abstract findPage(
    query: FindOutgoingLettersFilter,
  ): Promise<PaginatedResult<OutgoingLetterRecord>>
  abstract findById(id: string): Promise<OutgoingLetterRecord | null>
  abstract countStatusByYear(
    year: number,
  ): Promise<OutgoingLetterYearStatusCounts>
  abstract create(
    input: CreateOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord>
  abstract createAndIssueInTransaction(
    input: CreateAndIssueOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord>
  abstract reserveInTransaction(
    input: ReserveOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord>
  abstract update(
    id: string,
    input: UpdateOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord>
  abstract issueInTransaction(
    id: string,
    input: IssueOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord>
  abstract markVoid(
    id: string,
    input: MarkVoidOutgoingLetterRepoInput,
  ): Promise<OutgoingLetterRecord>
  abstract softDelete(id: string, actorId: string): Promise<void>
  abstract setArchiveFile(
    id: string,
    input: SetOutgoingArchiveFileRepoInput,
  ): Promise<OutgoingLetterRecord>
}
