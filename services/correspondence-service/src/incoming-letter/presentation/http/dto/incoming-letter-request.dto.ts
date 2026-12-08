import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  INCOMING_LETTER_URGENCIES,
  type IncomingLetterUrgency,
} from '../../../../shared/domain/enums.js'
import {
  emptyToNull,
  emptyToUndefined,
  optionalIntFromTransform,
} from '../../../../shared/presentation/http/dto-transforms.js'
import {
  INCOMING_DISPOSITION_STATUS_FILTERS,
  INCOMING_LETTER_SORT_FIELDS,
  INCOMING_SORT_ORDERS,
  type IncomingDispositionStatusFilter,
  type IncomingLetterSortField,
  type IncomingSortOrder,
} from '../../../domain/entities/incoming-letter.entity.js'

export class ListIncomingLettersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Transform(optionalIntFromTransform)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  @ApiPropertyOptional({ enum: INCOMING_LETTER_URGENCIES })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(INCOMING_LETTER_URGENCIES)
  urgency?: IncomingLetterUrgency

  @ApiPropertyOptional({ enum: INCOMING_DISPOSITION_STATUS_FILTERS })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(INCOMING_DISPOSITION_STATUS_FILTERS)
  dispositionStatus?: IncomingDispositionStatusFilter

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(150)
  search?: string

  @ApiPropertyOptional({
    enum: INCOMING_LETTER_SORT_FIELDS,
    default: 'receivedDate',
  })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(INCOMING_LETTER_SORT_FIELDS)
  sortBy?: IncomingLetterSortField

  @ApiPropertyOptional({ enum: INCOMING_SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(INCOMING_SORT_ORDERS)
  sortOrder?: IncomingSortOrder
}

export class CreateIncomingLetterRequestDto {
  @ApiProperty({ example: '421.3/012/DISDIK/2026', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  originLetterNumber!: string

  @ApiProperty({ example: '2026-12-05' })
  @IsDateString()
  letterDate!: string

  @ApiPropertyOptional({ example: '2026-12-07' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsDateString()
  receivedDate?: string

  @ApiProperty({ example: 'Dinas Pendidikan Kab. Garut', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  senderName!: string

  @ApiProperty({
    example: 'Undangan Rapat Koordinasi Madrasah',
    maxLength: 300,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  subject!: string

  @ApiPropertyOptional({ enum: INCOMING_LETTER_URGENCIES, default: 'NORMAL' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(INCOMING_LETTER_URGENCIES)
  urgency?: IncomingLetterUrgency

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  summary?: string | null
}

export class UpdateIncomingLetterRequestDto {
  @ApiPropertyOptional({ maxLength: 150 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  originLetterNumber?: string

  @ApiPropertyOptional({ example: '2026-12-05' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsDateString()
  letterDate?: string

  @ApiPropertyOptional({ example: '2026-12-07' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsDateString()
  receivedDate?: string

  @ApiPropertyOptional({ maxLength: 200 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  senderName?: string

  @ApiPropertyOptional({ maxLength: 300 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  subject?: string

  @ApiPropertyOptional({ enum: INCOMING_LETTER_URGENCIES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(INCOMING_LETTER_URGENCIES)
  urgency?: IncomingLetterUrgency

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  summary?: string | null
}
