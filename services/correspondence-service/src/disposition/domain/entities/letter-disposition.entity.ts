import type {
  DispositionStatus,
  IncomingLetterUrgency,
} from '../../../shared/domain/enums.js'

export interface LetterDispositionRecord {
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

export interface DispositionIncomingLetterSummary {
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
}

export interface LetterDispositionWithLetterRecord extends LetterDispositionRecord {
  incomingLetter: DispositionIncomingLetterSummary
}
