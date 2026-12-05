import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator'
import {
  FISCAL_PERIOD_STATUSES,
  type FiscalPeriodStatus,
} from '../../../../shared/domain/enums.js'
import type { FiscalPeriod } from '../../../domain/entities/fiscal-period.entity.js'

export class ListFiscalPeriodsQueryDto {
  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number
}

export class ReopenFiscalPeriodRequestDto {
  @ApiProperty({ minLength: 1, maxLength: 500 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reopenReason!: string
}

export class FiscalPeriodResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 2026 }) year!: number
  @ApiProperty({ example: 12 }) month!: number
  @ApiProperty({ enum: FISCAL_PERIOD_STATUSES }) status!: FiscalPeriodStatus
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  closedBy!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  closedAt!: string | null
  @ApiProperty({ type: String, nullable: true }) reopenReason!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reopenedBy!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  reopenedAt!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: FiscalPeriod): FiscalPeriodResponseDto {
    const dto = new FiscalPeriodResponseDto()
    dto.id = entity.id
    dto.year = entity.year
    dto.month = entity.month
    dto.status = entity.status
    dto.closedBy = entity.closedBy
    dto.closedAt = entity.closedAt ? entity.closedAt.toISOString() : null
    dto.reopenReason = entity.reopenReason
    dto.reopenedBy = entity.reopenedBy
    dto.reopenedAt = entity.reopenedAt ? entity.reopenedAt.toISOString() : null
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
