import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsDateString,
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
  DISCOUNT_TYPES,
  type DiscountType,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { StudentFeeConcessionRecord } from '../../../domain/entities/fee-config.entity.js'

export class ListStudentFeeConcessionsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  userId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  feeTypeId?: string

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean
}

export class CreateStudentFeeConcessionRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  userId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  feeTypeId!: string

  @ApiProperty({ enum: DISCOUNT_TYPES })
  @IsIn(DISCOUNT_TYPES)
  discountType!: DiscountType

  @ApiProperty({ example: 50, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  discountValue!: number

  @ApiProperty({ example: '2026-12-01' })
  @IsDateString()
  effectiveFrom!: string

  @ApiPropertyOptional({ type: String, example: '2027-06-30', nullable: true })
  @IsOptional()
  @IsDateString()
  effectiveTo?: string | null

  @ApiProperty({ example: 'Anak Guru', maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason!: string

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}

export class UpdateStudentFeeConcessionRequestDto {
  @ApiPropertyOptional({ enum: DISCOUNT_TYPES })
  @ValidateIf((_o, value) => value !== undefined)
  @IsIn(DISCOUNT_TYPES)
  discountType?: DiscountType

  @ApiPropertyOptional({ example: 50, minimum: 0.01 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  discountValue?: number

  @ApiPropertyOptional({ example: '2026-12-01' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsDateString()
  effectiveFrom?: string

  @ApiPropertyOptional({ type: String, example: '2027-06-30', nullable: true })
  @IsOptional()
  @IsDateString()
  effectiveTo?: string | null

  @ApiPropertyOptional({ maxLength: 1000 })
  @ValidateIf((_o, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason?: string

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}

export class StudentFeeConcessionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty({ format: 'uuid' }) feeTypeId!: string
  @ApiProperty({ enum: DISCOUNT_TYPES }) discountType!: DiscountType
  @ApiProperty({ example: 50 }) discountValue!: number
  @ApiProperty({ format: 'date-time' }) effectiveFrom!: string
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  effectiveTo!: string | null
  @ApiProperty() reason!: string
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'uuid' }) approvedBy!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(
    entity: StudentFeeConcessionRecord,
  ): StudentFeeConcessionResponseDto {
    const dto = new StudentFeeConcessionResponseDto()
    dto.id = entity.id
    dto.userId = entity.userId
    dto.feeTypeId = entity.feeTypeId
    dto.discountType = entity.discountType
    dto.discountValue = centsToNumber(entity.discountValueCents)
    dto.effectiveFrom = entity.effectiveFrom.toISOString()
    dto.effectiveTo = entity.effectiveTo
      ? entity.effectiveTo.toISOString()
      : null
    dto.reason = entity.reason
    dto.isActive = entity.isActive
    dto.approvedBy = entity.approvedBy
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
