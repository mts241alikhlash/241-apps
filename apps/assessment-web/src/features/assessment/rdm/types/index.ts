import type { AssessmentType } from '@/features/assessment/assessment-item'

export type RdmWorkbookKind = 'sumatif' | 'sas'

export interface RdmCandidateItem {
  id: string
  name: string
  type: AssessmentType
  maxScore: number
  material: string | null
  kktp: number | null
}

export interface RdmCandidatesResponse {
  sumatif: RdmCandidateItem[]
  sas: RdmCandidateItem[]
}

export interface RdmFillSheetSummary {
  sheetName: string
  itemId: string
  itemName: string
  written: number
}

export interface RdmItemRef {
  id: string
  name: string
}

export interface RdmFillSummary {
  kind: RdmWorkbookKind
  classSubjectWarning: string | null
  sheets: RdmFillSheetSummary[]
  unmatchedRows: number[]
  ambiguousRows: number[]
  missingStudents: string[]
  itemsNotSent: RdmItemRef[]
}

export interface RdmFillResponse {
  fileName: string
  fileBase64: string
  summary: RdmFillSummary
}

export interface RdmImportSheetPreview {
  sheetName: string
  name: string
  material?: string | null
  action: 'create' | 'update'
  itemId: string | null
  scoresToWrite: number
  unchanged: number
}

export interface RdmImportRowIssue {
  sheetName: string
  row: number
}

export interface RdmImportPreview {
  classSubjectWarning: string | null
  sheets: RdmImportSheetPreview[]
  unmatchedRows: RdmImportRowIssue[]
  invalidValues: RdmImportRowIssue[]
}

export interface RdmImportResponse {
  itemsCreated: number
  itemsUpdated: number
  scoresWritten: number
}

export interface RdmDownloadResult {
  fileName: string
  itemsNotIncluded: number
}

export interface RdmSetting {
  sumatifTypes: AssessmentType[]
  sasType: AssessmentType
}

export interface RdmAccount {
  configured: boolean
  username: string | null
  verifiedAt: string | null
}

export interface RdmAccountFormValues {
  username: string
  password: string
}

export type RdmPushStatus = 'SUCCESS' | 'FAILED' | 'SKIPPED'

export interface RdmPushDifference {
  studentName: string
  app: number | null
  rdm: number
}

export interface RdmPushResult {
  status: RdmPushStatus
  step: string | null
  message: string
  written: number
  unsentChanges: boolean
  differences: RdmPushDifference[]
}

export interface RdmPushStatusRow {
  teachingAssignmentId: string
  className: string
  subjectName: string
  teacherName: string | null
  accountVerified: boolean
  hasSnapshot: boolean
  lastPush: {
    status: RdmPushStatus
    step: string | null
    message: string
    batchId: string | null
    createdAt: string
  } | null
}
