import { ApiProperty } from '@nestjs/swagger'
import { QUESTION_TYPES } from '../../../../question/domain/value-objects/question-content.js'
import {
  EXAM_CATEGORIES,
  EXAM_SCHEDULE_KINDS,
  EXAM_TYPES,
  type ExamCategory,
  type ExamScheduleKind,
  type ExamType,
} from '../../../../exam-schedule/domain/entities/exam-schedule.entity.js'
import { categoryOf } from '../../../../exam-schedule/domain/policies/exam-category.policy.js'
import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import type { GradingSessionDetail } from '../../../application/use-cases/get-grading-session/get-grading-session.use-case.js'
import type { GradingItem } from '../../../application/grading-item.js'
import type { GradingSchedule } from '../../../application/use-cases/list-grading-schedules/list-grading-schedules.use-case.js'
import type { GradingSessionRow } from '../../../application/use-cases/list-grading-sessions/list-grading-sessions.use-case.js'

const SESSION_STATUSES = [
  'IN_PROGRESS',
  'SUBMITTED',
  'EXPIRED',
  'GRADED',
] as const

export class GradingScheduleDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() title!: string
  @ApiProperty({ format: 'uuid' }) subjectId!: string
  @ApiProperty({ format: 'uuid' }) classroomId!: string
  @ApiProperty({ type: String, nullable: true }) classroomName!: string | null
  @ApiProperty({ format: 'uuid' }) semesterId!: string
  @ApiProperty({ enum: EXAM_TYPES }) type!: ExamType
  @ApiProperty({ enum: EXAM_CATEGORIES }) category!: ExamCategory
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  packageId!: string | null
  @ApiProperty() durationMinutes!: number
  @ApiProperty({ enum: EXAM_SCHEDULE_KINDS }) kind!: ExamScheduleKind
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  makeupOfId!: string | null
  @ApiProperty({ format: 'date-time' }) startsAt!: string
  @ApiProperty({ format: 'date-time' }) endsAt!: string
  @ApiProperty() sessions!: number
  @ApiProperty() awaitingGrading!: number
  @ApiProperty() graded!: number

  static fromDomain(domain: GradingSchedule): GradingScheduleDto {
    const dto = new GradingScheduleDto()
    dto.id = domain.id
    dto.title =
      domain.kind === 'MAKEUP'
        ? `${domain.packageTitle} (Susulan)`
        : (domain.packageTitle ?? '')
    dto.subjectId = domain.subjectId
    dto.classroomId = domain.classroomId
    dto.classroomName = domain.classroomName
    dto.semesterId = domain.semesterId
    dto.type = domain.type
    dto.category = categoryOf(domain.type)
    dto.packageId = domain.packageId
    dto.durationMinutes = domain.durationMinutes
    dto.kind = domain.kind
    dto.makeupOfId = domain.makeupOfId
    dto.startsAt = domain.startsAt.toISOString()
    dto.endsAt = domain.endsAt.toISOString()
    dto.sessions = domain.sessions
    dto.awaitingGrading = domain.awaitingGrading
    dto.graded = domain.graded
    return dto
  }
}

export class GradingScheduleListResponseDto {
  @ApiProperty({ type: () => [GradingScheduleDto] }) data!: GradingScheduleDto[]
  @ApiProperty() total!: number
  @ApiProperty() page!: number
  @ApiProperty() limit!: number

  static fromDomain(
    domain: PaginatedResult<GradingSchedule>,
  ): GradingScheduleListResponseDto {
    const dto = new GradingScheduleListResponseDto()
    dto.data = domain.data.map((row) => GradingScheduleDto.fromDomain(row))
    dto.total = domain.total
    dto.page = domain.page
    dto.limit = domain.limit
    return dto
  }
}

export class GradingSessionRowDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Null when the student has not sat this exam or its makeups',
  })
  sessionId!: string | null
  @ApiProperty({ format: 'uuid' }) studentId!: string
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: String, nullable: true })
  participantNumber!: string | null
  @ApiProperty({ enum: SESSION_STATUSES, nullable: true })
  status!: GradingSessionRow['status']
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt!: string | null
  @ApiProperty({ type: Number, nullable: true }) rawScore!: number | null
  @ApiProperty({ type: Number, nullable: true }) maxScore!: number | null
  @ApiProperty() awaitingGrading!: boolean
  @ApiProperty() violationCount!: number
  @ApiProperty({ type: String, enum: ['PENDING', 'SENT'], nullable: true })
  publication!: 'PENDING' | 'SENT' | null
  @ApiProperty({
    description: 'True when the session belongs to a makeup of this exam',
  })
  makeup!: boolean

  static fromDomain(domain: GradingSessionRow): GradingSessionRowDto {
    const dto = new GradingSessionRowDto()
    dto.sessionId = domain.sessionId
    dto.studentId = domain.studentId
    dto.studentName = domain.studentName
    dto.studentNis = domain.studentNis
    dto.participantNumber = domain.participantNumber
    dto.status = domain.status
    dto.submittedAt = domain.submittedAt?.toISOString() ?? null
    dto.rawScore = domain.rawScore
    dto.maxScore = domain.maxScore
    dto.awaitingGrading = domain.awaitingGrading
    dto.violationCount = domain.violationCount
    dto.publication = domain.publication
    dto.makeup = domain.makeup
    return dto
  }
}

export class GradingSessionListResponseDto {
  @ApiProperty({ type: () => [GradingSessionRowDto] })
  data!: GradingSessionRowDto[]
  @ApiProperty() total!: number
  @ApiProperty() page!: number
  @ApiProperty() limit!: number

  static fromDomain(
    domain: PaginatedResult<GradingSessionRow>,
  ): GradingSessionListResponseDto {
    const dto = new GradingSessionListResponseDto()
    dto.data = domain.data.map((row) => GradingSessionRowDto.fromDomain(row))
    dto.total = domain.total
    dto.page = domain.page
    dto.limit = domain.limit
    return dto
  }
}

export class GradingItemDto {
  @ApiProperty({ format: 'uuid' }) questionId!: string
  @ApiProperty({ description: 'Position on the package, from 1' })
  number!: number
  @ApiProperty({ enum: QUESTION_TYPES }) type!: GradingItem['type']
  @ApiProperty({ description: 'True when a teacher scores it by hand' })
  manual!: boolean
  @ApiProperty() bodyHtml!: string
  @ApiProperty() points!: number
  @ApiProperty({ type: String, nullable: true }) guideHtml!: string | null
  @ApiProperty({ type: String, isArray: true, nullable: true })
  acceptedAnswers!: string[] | null
  @ApiProperty({
    type: 'array',
    nullable: true,
    items: {
      type: 'object',
      properties: { key: { type: 'string' }, html: { type: 'string' } },
      required: ['key', 'html'],
    },
  })
  choices!: { key: string; html: string }[] | null
  @ApiProperty({ type: String, isArray: true, nullable: true })
  correctKeys!: string[] | null
  @ApiProperty({ type: Boolean, nullable: true })
  correctValue!: boolean | null
  @ApiProperty({ type: 'object', additionalProperties: true, nullable: true })
  answer!: Record<string, unknown> | null
  @ApiProperty({ type: Number, nullable: true }) score!: number | null
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  gradedAt!: string | null
  @ApiProperty() needsGrading!: boolean

  static fromDomain(domain: GradingItem): GradingItemDto {
    const dto = new GradingItemDto()
    dto.questionId = domain.questionId
    dto.number = domain.number
    dto.type = domain.type
    dto.manual = domain.manual
    dto.bodyHtml = domain.bodyHtml
    dto.points = domain.points
    dto.guideHtml = domain.guideHtml
    dto.acceptedAnswers = domain.acceptedAnswers
    dto.choices = domain.choices
    dto.correctKeys = domain.correctKeys
    dto.correctValue = domain.correctValue
    dto.answer = domain.answer ? { ...domain.answer } : null
    dto.score = domain.score
    dto.note = domain.note
    dto.gradedAt = domain.gradedAt?.toISOString() ?? null
    dto.needsGrading = domain.needsGrading
    return dto
  }
}

export class GradingSessionSummaryDto {
  @ApiProperty({ format: 'uuid' }) sessionId!: string
  @ApiProperty({ format: 'uuid' }) scheduleId!: string
  @ApiProperty({ format: 'uuid' }) studentId!: string
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: String, nullable: true })
  participantNumber!: string | null
  @ApiProperty({ enum: SESSION_STATUSES }) status!: string
  @ApiProperty({ type: Number, nullable: true }) rawScore!: number | null
  @ApiProperty({ type: Number, nullable: true }) maxScore!: number | null
}

export class GradingSessionDetailDto {
  @ApiProperty({ type: () => GradingSessionSummaryDto })
  session!: GradingSessionSummaryDto
  @ApiProperty({ type: () => [GradingItemDto] }) items!: GradingItemDto[]

  static fromDomain(domain: GradingSessionDetail): GradingSessionDetailDto {
    const dto = new GradingSessionDetailDto()
    dto.session = { ...domain.session }
    dto.items = domain.items.map((item) => GradingItemDto.fromDomain(item))
    return dto
  }
}
