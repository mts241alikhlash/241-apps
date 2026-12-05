import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  BILLING_CYCLES,
  type BillingCycle,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { FeeTypeRecord } from '../../../domain/entities/fee-config.entity.js'

export class ListFeeTypesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  fundId?: string

  @ApiPropertyOptional({ enum: BILLING_CYCLES })
  @IsOptional()
  @IsIn(BILLING_CYCLES)
  billingCycle?: BillingCycle

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class CreateFeeTypeRequestDto {
  @ApiProperty({ example: 'SPP_MAHAD', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code!: string

  @ApiProperty({ example: "SPP Ma'had Bulanan", maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  fundId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  categoryId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  receivableCoaId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  revenueCoaId!: string

  @ApiProperty({ enum: BILLING_CYCLES })
  @IsIn(BILLING_CYCLES)
  billingCycle!: BillingCycle

  @ApiProperty({ example: 150000, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  defaultAmount!: number

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}

export class UpdateFeeTypeRequestDto {
  @ApiPropertyOptional({ maxLength: 50 })
  @ValidateIf((_o, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code?: string

  @ApiPropertyOptional({ maxLength: 150 })
  @ValidateIf((_o, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  fundId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  categoryId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  receivableCoaId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsUUID('4')
  revenueCoaId?: string

  @ApiPropertyOptional({ enum: BILLING_CYCLES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(BILLING_CYCLES)
  billingCycle?: BillingCycle

  @ApiPropertyOptional({ example: 150000, minimum: 0 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  defaultAmount?: number

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}

export class FeeTypeResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'SPP_BULANAN' }) code!: string
  @ApiProperty({ example: 'SPP Bulanan' }) name!: string
  @ApiProperty({ format: 'uuid' }) fundId!: string
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ format: 'uuid' }) receivableCoaId!: string
  @ApiProperty({ format: 'uuid' }) revenueCoaId!: string
  @ApiProperty({ enum: BILLING_CYCLES }) billingCycle!: BillingCycle
  @ApiProperty({ example: 150000 }) defaultAmount!: number
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: FeeTypeRecord): FeeTypeResponseDto {
    const dto = new FeeTypeResponseDto()
    dto.id = entity.id
    dto.code = entity.code
    dto.name = entity.name
    dto.fundId = entity.fundId
    dto.categoryId = entity.categoryId
    dto.receivableCoaId = entity.receivableCoaId
    dto.revenueCoaId = entity.revenueCoaId
    dto.billingCycle = entity.billingCycle
    dto.defaultAmount = centsToNumber(entity.defaultAmountCents)
    dto.isActive = entity.isActive
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
