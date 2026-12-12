import type { RdmStep } from './rdm-gateway.js'

export type RdmPushStatus = 'SUCCESS' | 'FAILED' | 'SKIPPED'

export type RdmPushStep = RdmStep | 'snapshot' | 'match' | 'compare'

export interface RdmPushRecordInput {
  teachingAssignmentId: string
  pushedById: string
  batchId: string | null
  status: RdmPushStatus
  step: RdmPushStep | null
  message: string
  written: number
}

export abstract class IRdmPushRepository {
  abstract record(input: RdmPushRecordInput): Promise<void>
}
