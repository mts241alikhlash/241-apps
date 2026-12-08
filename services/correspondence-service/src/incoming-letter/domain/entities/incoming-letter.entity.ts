import {
  DISPOSITION_STATUSES,
  type DispositionStatus,
  type IncomingLetterUrgency,
} from '../../../shared/domain/enums.js'

export const INCOMING_LETTER_SORT_FIELDS = [
  'receivedDate',
  'letterDate',
  'agendaNumber',
  'createdAt',
] as const
export type IncomingLetterSortField =
  (typeof INCOMING_LETTER_SORT_FIELDS)[number]

export const INCOMING_SORT_ORDERS = ['asc', 'desc'] as const
export type IncomingSortOrder = (typeof INCOMING_SORT_ORDERS)[number]

export const INCOMING_DISPOSITION_STATUS_FILTERS = [
  'NONE',
  ...DISPOSITION_STATUSES,
] as const
export type IncomingDispositionStatusFilter =
  (typeof INCOMING_DISPOSITION_STATUS_FILTERS)[number]

export interface IncomingLetterDispositionRecord {
  id: string
  incomingLetterId: string
  assigneeUserId: string
  assigneeNameSnapshot: string
  assigneePositionSnapshot: string | null
  instruction: string
  dueDate: Date | null
  status: DispositionStatus
  completionNote: string | null
  assignedById: string
  updatedById: string | null
  completedAt: Date | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}

export interface IncomingLetterRecord {
  id: string
  agendaYear: number
  agendaNumber: number
  originLetterNumber: string
  letterDate: Date
  receivedDate: Date
  senderName: string
  subject: string
  urgency: IncomingLetterUrgency
  summary: string | null
  fileStorageKey: string | null
  fileOriginalName: string | null
  fileMimeType: string | null
  fileSizeBytes: number | null
  createdById: string
  updatedById: string | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
  dispositions: IncomingLetterDispositionRecord[]
}
