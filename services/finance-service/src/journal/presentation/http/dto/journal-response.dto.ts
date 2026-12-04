import { ApiProperty } from '@nestjs/swagger'
import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import {
  JOURNAL_SOURCE_TYPES,
  type JournalSourceType,
  JOURNAL_STATUSES,
  type JournalStatus,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  JournalEntryRecord,
  JournalLineRecord,
} from '../../../domain/entities/journal-entry.entity.js'

export class JournalLineResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 1 }) lineOrder!: number
  @ApiProperty({ format: 'uuid' }) accountId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  categoryId!: string | null
  @ApiProperty({ example: 500000 }) debit!: number
  @ApiProperty({ example: 0 }) credit!: number
  @ApiProperty({ type: String, nullable: true }) memo!: string | null

  static fromDomain(line: JournalLineRecord): JournalLineResponseDto {
    const dto = new JournalLineResponseDto()
    dto.id = line.id
    dto.lineOrder = line.lineOrder
    dto.accountId = line.accountId
    dto.fundId = line.fundId
    dto.categoryId = line.categoryId
    dto.debit = centsToNumber(line.debitCents)
    dto.credit = centsToNumber(line.creditCents)
    dto.memo = line.memo
    return dto
  }
}

export class JournalEntryResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'JU-202612-0001' }) entryNumber!: string
  @ApiProperty({ format: 'date-time' }) entryDate!: string
  @ApiProperty() description!: string
  @ApiProperty({ enum: JOURNAL_SOURCE_TYPES }) sourceType!: JournalSourceType
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  sourceId!: string | null
  @ApiProperty({ type: String, nullable: true }) sourceRef!: string | null
  @ApiProperty({ enum: JOURNAL_STATUSES }) status!: JournalStatus
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reversesEntryId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reversedByEntryId!: string | null
  @ApiProperty({ format: 'uuid' }) createdBy!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ type: () => [JournalLineResponseDto] })
  lines!: JournalLineResponseDto[]

  static fromDomain(entity: JournalEntryRecord): JournalEntryResponseDto {
    const dto = new JournalEntryResponseDto()
    dto.id = entity.id
    dto.entryNumber = entity.entryNumber
    dto.entryDate = entity.entryDate.toISOString()
    dto.description = entity.description
    dto.sourceType = entity.sourceType
    dto.sourceId = entity.sourceId
    dto.sourceRef = entity.sourceRef
    dto.status = entity.status
    dto.reversesEntryId = entity.reversesEntryId
    dto.reversedByEntryId = entity.reversedByEntryId
    dto.createdBy = entity.createdBy
    dto.createdAt = entity.createdAt.toISOString()
    dto.lines = entity.lines.map((line) =>
      JournalLineResponseDto.fromDomain(line),
    )
    return dto
  }
}

export class JournalListResponseMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number

  static fromDomain(meta: PaginationMeta): JournalListResponseMetaDto {
    const dto = new JournalListResponseMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    return dto
  }
}

export class JournalListResponseDto {
  @ApiProperty({ type: () => [JournalEntryResponseDto] })
  data!: JournalEntryResponseDto[]

  @ApiProperty({ type: () => JournalListResponseMetaDto })
  meta!: JournalListResponseMetaDto

  static fromDomain(
    result: PaginatedResponse<JournalEntryRecord>,
  ): JournalListResponseDto {
    const dto = new JournalListResponseDto()
    dto.data = result.data.map((entry) =>
      JournalEntryResponseDto.fromDomain(entry),
    )
    dto.meta = JournalListResponseMetaDto.fromDomain(result.meta)
    return dto
  }
}
