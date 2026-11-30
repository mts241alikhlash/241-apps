import type { ExamDeliveryMode } from '../../../exam-activity/domain/entities/exam-activity.entity.js'

export const EXAM_SCHEDULE_STATUSES = ['SCHEDULED', 'CANCELLED'] as const

export const EXAM_TYPES = ['DAILY', 'ASSIGNMENT', 'MIDTERM', 'FINAL'] as const

export const EXAM_CATEGORIES = ['EXAM', 'NON_EXAM'] as const

export type ExamCategory = (typeof EXAM_CATEGORIES)[number]

export const EXAM_SCHEDULE_KINDS = ['REGULAR', 'MAKEUP'] as const

export type ExamScheduleKind = (typeof EXAM_SCHEDULE_KINDS)[number]

export const MAKEUP_REASONS = ['SICK', 'PERMITTED', 'ABSENT', 'OTHER'] as const

export type MakeupReason = (typeof MAKEUP_REASONS)[number]

export type ExamType = (typeof EXAM_TYPES)[number]

export type ExamScheduleStatus = (typeof EXAM_SCHEDULE_STATUSES)[number]

export interface ExamSchedule {
  id: string
  deliveryMode: ExamDeliveryMode
  packageId: string | null
  packageTitle: string | null
  subjectId: string
  classroomId: string
  semesterId: string
  eventId: string | null
  eventName?: string | null
  startsAt: Date
  endsAt: Date
  durationMinutes: number
  type: ExamType
  kind: ExamScheduleKind
  makeupOfId: string | null
  tokenRotation: number
  activityId?: string | null
  activityTokenRotation?: number | null
  activityTokenMode?: 'ROTATING' | 'STATIC' | null
  activityPolicy?: unknown
  minSubmitMinutes: number
  status: ExamScheduleStatus
  createdById: string
  createdAt: Date
  updatedAt: Date
}

export interface ExamScheduleView extends ExamSchedule {
  classroomName: string | null
  hasSessions?: boolean
}
