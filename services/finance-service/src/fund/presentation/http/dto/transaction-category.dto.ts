import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  CATEGORY_DIRECTIONS,
  type CategoryDirection,
  CATEGORY_SCOPES,
  type CategoryScope,
} from '../../../../shared/domain/enums.js'
import type { TransactionCategory } from '../../../domain/entities/transaction-category.entity.js'

export class ListTransactionCategoriesQueryDto {
  @ApiPropertyOptional({ enum: CATEGORY_DIRECTIONS })
  @IsOptional()
  @IsIn(CATEGORY_DIRECTIONS)
  direction?: CategoryDirection

  @ApiPropertyOptional({ enum: CATEGORY_SCOPES })
  @IsOptional()
  @IsIn(CATEGORY_SCOPES)
  scope?: CategoryScope

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean
}

export class CreateTransactionCategoryRequestDto {
  @ApiProperty({ example: 'OPERASIONAL_KANTOR', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code!: string

  @ApiProperty({ example: 'Operasional Kantor', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ enum: CATEGORY_DIRECTIONS })
  @IsIn(CATEGORY_DIRECTIONS)
  direction!: CategoryDirection

  @ApiPropertyOptional({ enum: CATEGORY_SCOPES, default: 'GENERAL' })
  @IsOptional()
  @IsIn(CATEGORY_SCOPES)
  scope?: CategoryScope

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  coaAccountId!: string

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class UpdateTransactionCategoryRequestDto {
  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code?: string

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ enum: CATEGORY_DIRECTIONS })
  @IsOptional()
  @IsIn(CATEGORY_DIRECTIONS)
  direction?: CategoryDirection

  @ApiPropertyOptional({ enum: CATEGORY_SCOPES })
  @IsOptional()
  @IsIn(CATEGORY_SCOPES)
  scope?: CategoryScope

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  coaAccountId?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}

export class SetTransactionCategoryStatusRequestDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean
}

export class TransactionCategoryResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) fundId!: string
  @ApiProperty({ example: 'UANG_SPP' }) code!: string
  @ApiProperty({ example: 'Uang SPP' }) name!: string
  @ApiProperty({ enum: CATEGORY_DIRECTIONS }) direction!: CategoryDirection
  @ApiProperty({ enum: CATEGORY_SCOPES }) scope!: CategoryScope
  @ApiProperty({ format: 'uuid' }) coaAccountId!: string
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(
    entity: TransactionCategory,
  ): TransactionCategoryResponseDto {
    const dto = new TransactionCategoryResponseDto()
    dto.id = entity.id
    dto.fundId = entity.fundId
    dto.code = entity.code
    dto.name = entity.name
    dto.direction = entity.direction
    dto.scope = entity.scope
    dto.coaAccountId = entity.coaAccountId
    dto.isActive = entity.isActive
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
