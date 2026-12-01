import type { Prisma } from '../../../../generated/prisma/client.js'
import type { ExamSchedule } from '../../../domain/entities/exam-schedule.entity.js'
import type { ScheduleParticipant } from '../../../domain/entities/schedule-participant.entity.js'

export const SCHEDULE_INCLUDE = {
  package: { select: { title: true, subjectId: true } },
  event: { select: { name: true } },
  activity: {
    select: {
      tokenMode: true,
      tokenRotation: true,
      policy: true,
      subjectId: true,
    },
  },
} satisfies Prisma.ExamScheduleInclude

type Row = Prisma.ExamScheduleGetPayload<{ include: typeof SCHEDULE_INCLUDE }>

export function toSchedule(row: Row): ExamSchedule {
  return {
    id: row.id,
    deliveryMode: row.deliveryMode,
    packageId: row.packageId,
    packageTitle: row.package?.title ?? null,
    subjectId: row.package?.subjectId ?? row.activity?.subjectId ?? '',
    classroomId: row.classroomId,
    semesterId: row.semesterId,
    eventId: row.eventId,
    eventName: row.event?.name ?? null,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    durationMinutes: row.durationMinutes,
    type: row.type,
    kind: row.kind,
    makeupOfId: row.makeupOfId,
    tokenRotation: row.tokenRotation,
    activityId: row.activityId,
    activityTokenRotation: row.activity?.tokenRotation ?? null,
    activityTokenMode: row.activity?.tokenMode ?? null,
    activityPolicy: row.activity?.policy ?? null,
    minSubmitMinutes: row.minSubmitMinutes,
    status: row.status,
    createdById: row.createdById,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

type ParticipantRow = Prisma.ExamScheduleParticipantGetPayload<object>

export function toParticipant(row: ParticipantRow): ScheduleParticipant {
  return {
    scheduleId: row.scheduleId,
    studentId: row.studentId,
    reason: row.reason,
    note: row.note,
    addedById: row.addedById,
    createdAt: row.createdAt,
  }
}
