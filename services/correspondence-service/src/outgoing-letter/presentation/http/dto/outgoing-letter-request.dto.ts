import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  LETTER_LAYOUT_TYPES,
  type LetterLayoutType,
  OUTGOING_LETTER_MODES,
  OUTGOING_LETTER_STATUSES,
  type OutgoingLetterMode,
  type OutgoingLetterStatus,
} from '../../../../shared/domain/enums.js'
import { DecreeSectionsDto } from '../../../../template/presentation/http/dto/decree-sections.dto.js'
import {
  OUTGOING_LETTER_SORT_FIELDS,
  type OutgoingLetterSortField,
  SORT_ORDERS,
  type SortOrder,
} from '../../../domain/entities/outgoing-letter.entity.js'
import {
  emptyToNull,
  emptyToUndefined,
  optionalIntFromTransform,
} from './dto-transforms.js'

const CREATABLE_OUTGOING_LETTER_MODES = ['COMPOSED', 'EXTERNAL_UPLOAD'] as const

export class ListOutgoingLettersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Transform(optionalIntFromTransform)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID('4')
  categoryId?: string

  @ApiPropertyOptional({ enum: OUTGOING_LETTER_STATUSES })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(OUTGOING_LETTER_STATUSES)
  status?: OutgoingLetterStatus

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(150)
  search?: string

  @ApiPropertyOptional({
    enum: OUTGOING_LETTER_SORT_FIELDS,
    default: 'letterDate',
  })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(OUTGOING_LETTER_SORT_FIELDS)
  sortBy?: OutgoingLetterSortField

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder
}

export class CreateOutgoingLetterRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  categoryId!: string

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUUID('4')
  templateId?: string | null

  @ApiPropertyOptional({
    enum: CREATABLE_OUTGOING_LETTER_MODES,
    default: 'COMPOSED',
  })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(CREATABLE_OUTGOING_LETTER_MODES)
  mode?: OutgoingLetterMode

  @ApiPropertyOptional({ enum: LETTER_LAYOUT_TYPES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(LETTER_LAYOUT_TYPES)
  layoutType?: LetterLayoutType

  @ApiPropertyOptional({ example: '2026-12-07' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsDateString()
  letterDate?: string

  @ApiPropertyOptional({ type: String, maxLength: 80, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(80)
  hijriDateText?: string | null

  @ApiPropertyOptional({ example: 'Bandung', maxLength: 80 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  city?: string

  @ApiPropertyOptional({ example: 'Pemberitahuan Kegiatan', maxLength: 300 })
  @ValidateIf(
    (obj: CreateOutgoingLetterRequestDto, value: unknown) =>
      value !== undefined || !obj.templateId,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  subject?: string

  @ApiPropertyOptional({ type: String, maxLength: 255, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(255)
  recipientSummary?: string | null

  @ApiPropertyOptional({ default: '-', maxLength: 100 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  attachmentLabel?: string

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showRecipientBlock?: boolean

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  recipientHtml?: string | null

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showBasmalah?: boolean

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showHijriDate?: boolean

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showClosingMotto?: boolean

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  bodyHtml?: string | null

  @ApiPropertyOptional({ type: DecreeSectionsDto, nullable: true })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => DecreeSectionsDto)
  decreeSections?: DecreeSectionsDto | null

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  hasAppendix?: boolean

  @ApiPropertyOptional({ type: String, maxLength: 255, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(255)
  appendixTitle?: string | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  appendixHtml?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUUID('4')
  signerId?: string | null

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  useDigitalSignature?: boolean

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  useDigitalStamp?: boolean

  @ApiPropertyOptional({ type: String, maxLength: 20, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(20)
  subjectEntityType?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUUID('4')
  subjectEntityId?: string | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  notes?: string | null

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  issueImmediately?: boolean
}

export class ReserveOutgoingLetterRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  categoryId!: string

  @ApiPropertyOptional({
    enum: OUTGOING_LETTER_MODES,
    default: 'RESERVED_ONLY',
  })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(OUTGOING_LETTER_MODES)
  mode?: OutgoingLetterMode

  @ApiPropertyOptional({ enum: LETTER_LAYOUT_TYPES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(LETTER_LAYOUT_TYPES)
  layoutType?: LetterLayoutType

  @ApiPropertyOptional({ example: '2026-12-07' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsDateString()
  letterDate?: string

  @ApiPropertyOptional({ type: String, maxLength: 80, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(80)
  hijriDateText?: string | null

  @ApiPropertyOptional({ example: 'Bandung', maxLength: 80 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  city?: string

  @ApiPropertyOptional({ maxLength: 300 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @MaxLength(300)
  subject?: string

  @ApiPropertyOptional({ type: String, maxLength: 255, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(255)
  recipientSummary?: string | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  notes?: string | null
}

export class VoidOutgoingLetterRequestDto {
  @ApiProperty({ example: 'Perlu perbaikan redaksi', maxLength: 300 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  voidReason!: string
}
