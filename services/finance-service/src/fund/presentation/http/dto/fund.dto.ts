import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  FUND_KINDS,
  type FundKind,
  FUND_RESTRICTIONS,
  type FundRestriction,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { FundWithBalance } from '../../../domain/entities/fund.entity.js'

export class ListFundsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ enum: FUND_KINDS })
  @IsOptional()
  @IsIn(FUND_KINDS)
  kind?: FundKind

  @ApiPropertyOptional({ enum: FUND_RESTRICTIONS })
  @IsOptional()
  @IsIn(FUND_RESTRICTIONS)
  restriction?: FundRestriction
}

export class CreateFundRequestDto {
  @ApiProperty({ example: 'EKSTRA', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code!: string

  @ApiProperty({ example: 'Dana Ekstrakurikuler', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ enum: FUND_RESTRICTIONS })
  @IsIn(FUND_RESTRICTIONS)
  restriction!: FundRestriction

  @ApiPropertyOptional({ enum: FUND_KINDS, default: 'OPERATIONAL' })
  @IsOptional()
  @IsIn(FUND_KINDS)
  kind?: FundKind

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class UpdateFundRequestDto {
  @ApiPropertyOptional({ maxLength: 30 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code?: string

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ enum: FUND_RESTRICTIONS })
  @IsOptional()
  @IsIn(FUND_RESTRICTIONS)
  restriction?: FundRestriction

  @ApiPropertyOptional({ enum: FUND_KINDS })
  @IsOptional()
  @IsIn(FUND_KINDS)
  kind?: FundKind

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class SetFundStatusRequestDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean
}

export class FundResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'SPP' }) code!: string
  @ApiProperty({ example: 'SPP & Operasional' }) name!: string
  @ApiProperty({ enum: FUND_RESTRICTIONS }) restriction!: FundRestriction
  @ApiProperty({ enum: FUND_KINDS }) kind!: FundKind
  @ApiProperty({ type: String, nullable: true }) description!: string | null
  @ApiProperty() isSystem!: boolean
  @ApiProperty() isActive!: boolean
  @ApiProperty() sortOrder!: number
  @ApiProperty({ example: 950000 }) cashBalance!: number
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: FundWithBalance): FundResponseDto {
    const dto = new FundResponseDto()
    dto.id = entity.id
    dto.code = entity.code
    dto.name = entity.name
    dto.restriction = entity.restriction
    dto.kind = entity.kind
    dto.description = entity.description
    dto.isSystem = entity.isSystem
    dto.isActive = entity.isActive
    dto.sortOrder = entity.sortOrder
    dto.cashBalance = centsToNumber(entity.cashBalanceCents)
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
