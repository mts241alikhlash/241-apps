import { ApiProperty } from '@nestjs/swagger'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import {
  DISPOSITION_STATUSES,
  type DispositionStatus,
  INCOMING_LETTER_URGENCIES,
  type IncomingLetterUrgency,
} from '../../../../shared/domain/enums.js'
import type {
  DispositionIncomingLetterSummary,
  LetterDispositionRecord,
  LetterDispositionWithLetterRecord,
} from '../../../domain/entities/letter-disposition.entity.js'

export class DispositionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) incomingLetterId!: string
  @ApiProperty({ format: 'uuid' }) assigneeUserId!: string
  @ApiProperty() assigneeNameSnapshot!: string
  @ApiProperty({ type: String, nullable: true })
  assigneePositionSnapshot!: string | null
  @ApiProperty() instruction!: string
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  dueDate!: string | null
  @ApiProperty({ enum: DISPOSITION_STATUSES }) status!: DispositionStatus
  @ApiProperty({ type: String, nullable: true }) completionNote!: string | null
  @ApiProperty({ format: 'uuid' }) assignedById!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  updatedById!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  completedAt!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: LetterDispositionRecord): DispositionResponseDto {
    const dto = new DispositionResponseDto()
    dto.id = entity.id
    dto.incomingLetterId = entity.incomingLetterId
    dto.assigneeUserId = entity.assigneeUserId
    dto.assigneeNameSnapshot = entity.assigneeNameSnapshot
    dto.assigneePositionSnapshot = entity.assigneePositionSnapshot
    dto.instruction = entity.instruction
    dto.dueDate = entity.dueDate ? entity.dueDate.toISOString() : null
    dto.status = entity.status
    dto.completionNote = entity.completionNote
    dto.assignedById = entity.assignedById
    dto.updatedById = entity.updatedById
    dto.completedAt = entity.completedAt
      ? entity.completedAt.toISOString()
      : null
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class MyDispositionIncomingLetterDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() agendaYear!: number
  @ApiProperty() agendaNumber!: number
  @ApiProperty() originLetterNumber!: string
  @ApiProperty({ format: 'date-time' }) letterDate!: string
  @ApiProperty({ format: 'date-time' }) receivedDate!: string
  @ApiProperty() senderName!: string
  @ApiProperty() subject!: string
  @ApiProperty({ enum: INCOMING_LETTER_URGENCIES })
  urgency!: IncomingLetterUrgency
  @ApiProperty({ type: String, nullable: true }) summary!: string | null
  @ApiProperty({ type: String, nullable: true }) fileStorageKey!: string | null
  @ApiProperty({ type: String, nullable: true })
  fileOriginalName!: string | null
  @ApiProperty({ type: String, nullable: true }) fileMimeType!: string | null
  @ApiProperty({ type: Number, nullable: true }) fileSizeBytes!: number | null

  static fromDomain(
    entity: DispositionIncomingLetterSummary,
  ): MyDispositionIncomingLetterDto {
    const dto = new MyDispositionIncomingLetterDto()
    dto.id = entity.id
    dto.agendaYear = entity.agendaYear
    dto.agendaNumber = entity.agendaNumber
    dto.originLetterNumber = entity.originLetterNumber
    dto.letterDate = entity.letterDate.toISOString()
    dto.receivedDate = entity.receivedDate.toISOString()
    dto.senderName = entity.senderName
    dto.subject = entity.subject
    dto.urgency = entity.urgency
    dto.summary = entity.summary
    dto.fileStorageKey = entity.fileStorageKey
    dto.fileOriginalName = entity.fileOriginalName
    dto.fileMimeType = entity.fileMimeType
    dto.fileSizeBytes = entity.fileSizeBytes
    return dto
  }
}

export class MyDispositionResponseDto extends DispositionResponseDto {
  @ApiProperty({ type: () => MyDispositionIncomingLetterDto })
  incomingLetter!: MyDispositionIncomingLetterDto

  static override fromDomain(
    entity: LetterDispositionWithLetterRecord,
  ): MyDispositionResponseDto {
    const dto = new MyDispositionResponseDto()
    Object.assign(dto, DispositionResponseDto.fromDomain(entity))
    dto.incomingLetter = MyDispositionIncomingLetterDto.fromDomain(
      entity.incomingLetter,
    )
    return dto
  }
}

export class DispositionPaginationMetaDto {
  @ApiProperty() page!: number
  @ApiProperty() limit!: number
  @ApiProperty() total!: number
  @ApiProperty() totalPages!: number
}

export class MyDispositionListResponseDto {
  @ApiProperty({ type: () => [MyDispositionResponseDto] })
  data!: MyDispositionResponseDto[]

  @ApiProperty({ type: () => DispositionPaginationMetaDto })
  meta!: DispositionPaginationMetaDto

  static fromDomain(
    result: PaginatedResponse<LetterDispositionWithLetterRecord>,
  ): MyDispositionListResponseDto {
    const dto = new MyDispositionListResponseDto()
    dto.data = result.data.map((item) =>
      MyDispositionResponseDto.fromDomain(item),
    )
    dto.meta = result.meta
    return dto
  }
}
