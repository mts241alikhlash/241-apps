import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import {
  JOURNAL_SOURCE_TYPES,
  type JournalSourceType,
  JOURNAL_STATUSES,
  type JournalStatus,
} from '../../../../shared/domain/enums.js'
import {
  JOURNAL_SORT_KEYS,
  type JournalSortKey,
  SORT_ORDERS,
  type SortOrder,
} from '../../../domain/repositories/journal.repository.js'

export class ListJournalsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: JOURNAL_SORT_KEYS, default: 'entryDate' })
  @IsOptional()
  @IsIn(JOURNAL_SORT_KEYS)
  sortBy?: JournalSortKey

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(SORT_ORDERS)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fromDate?: string

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  toDate?: string

  @ApiPropertyOptional({ enum: JOURNAL_SOURCE_TYPES })
  @IsOptional()
  @IsIn(JOURNAL_SOURCE_TYPES)
  sourceType?: JournalSourceType

  @ApiPropertyOptional({ enum: JOURNAL_STATUSES })
  @IsOptional()
  @IsIn(JOURNAL_STATUSES)
  status?: JournalStatus

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  accountId?: string
}

export class JournalLineRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  accountId!: string

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  fundId?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  categoryId?: string | null

  @ApiPropertyOptional({ example: 500000, minimum: 0, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  debit?: number

  @ApiPropertyOptional({ example: 0, minimum: 0, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  credit?: number

  @ApiPropertyOptional({ type: String, maxLength: 500, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  memo?: string | null
}

export class PostManualJournalRequestDto {
  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  entryDate!: string

  @ApiProperty({
    example: 'Penyesuaian beban listrik Desember',
    minLength: 1,
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description!: string

  @ApiProperty({ type: () => [JournalLineRequestDto], minItems: 2 })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => JournalLineRequestDto)
  lines!: JournalLineRequestDto[]
}

export class OpeningBalanceLineRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  accountId!: string

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  fundId?: string | null

  @ApiPropertyOptional({ example: 1000000, minimum: 0, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  debit?: number

  @ApiPropertyOptional({ example: 0, minimum: 0, default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  credit?: number

  @ApiPropertyOptional({ type: String, maxLength: 500, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  memo?: string | null
}

export class PostOpeningBalanceRequestDto {
  @ApiProperty({ example: '2026-12-01' })
  @IsDateString()
  entryDate!: string

  @ApiProperty({
    example: 'Saldo awal migrasi Excel',
    minLength: 1,
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description!: string

  @ApiProperty({ type: () => [OpeningBalanceLineRequestDto], minItems: 1 })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OpeningBalanceLineRequestDto)
  lines!: OpeningBalanceLineRequestDto[]
}

export class ReverseJournalRequestDto {
  @ApiProperty({
    example: 'Koreksi salah nominal',
    minLength: 1,
    maxLength: 500,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string

  @ApiPropertyOptional({ example: '2026-12-04' })
  @IsOptional()
  @IsDateString()
  reversalDate?: string
}
