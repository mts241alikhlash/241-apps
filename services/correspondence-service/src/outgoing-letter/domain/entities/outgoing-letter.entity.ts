import type { DecreeSections } from '../../../shared/domain/decree-sections.policy.js'
import type {
  LetterLayoutType,
  OutgoingLetterMode,
  OutgoingLetterStatus,
} from '../../../shared/domain/enums.js'

export const SNAPSHOT_ASSET_SLOTS = [
  'logo',
  'stamp',
  'basmalah',
  'signature',
] as const
export type SnapshotAssetSlot = (typeof SNAPSHOT_ASSET_SLOTS)[number]

export const OUTGOING_LETTER_SORT_FIELDS = [
  'letterDate',
  'letterNumber',
  'createdAt',
] as const
export type OutgoingLetterSortField =
  (typeof OUTGOING_LETTER_SORT_FIELDS)[number]

export const SORT_ORDERS = ['asc', 'desc'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

export interface OutgoingLetterCaller {
  id: string
  permissions: string[]
}

export interface LetterheadSnapshot {
  institutionCode: string
  defaultCity: string
  arabicInstitutionName: string
  institutionTitle: string
  addressLines: string
  phone: string | null
  email: string | null
  accreditationBar: string | null
  logoStorageKey: string | null
  stampStorageKey: string | null
  basmalahStorageKey: string | null
  closingMottoArabic: string
}

export interface SignerSnapshot {
  name: string
  title: string
  nip: string | null
  signatureStorageKey: string | null
}

export interface OutgoingLetterRecord {
  id: string
  categoryId: string
  templateId: string | null
  mode: OutgoingLetterMode
  status: OutgoingLetterStatus
  layoutType: LetterLayoutType
  letterYear: number
  sequenceNumber: number | null
  letterNumber: string | null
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
  letterheadSnapshot: LetterheadSnapshot | null
  signerSnapshot: SignerSnapshot | null
  archiveFileStorageKey: string | null
  archiveFileOriginalName: string | null
  archiveFileMimeType: string | null
  archiveFileSizeBytes: number | null
  issuedAt: Date | null
  issuedById: string | null
  voidedAt: Date | null
  voidedById: string | null
  voidReason: string | null
  notes: string | null
  createdById: string
  updatedById: string | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}
