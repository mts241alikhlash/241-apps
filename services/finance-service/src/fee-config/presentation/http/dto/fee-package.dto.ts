import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  FeePackageItemRecord,
  FeePackageRecord,
} from '../../../domain/entities/fee-config.entity.js'

export class ListFeePackagesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class FeePackageItemInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  feeTypeId!: string

  @ApiProperty({ example: 900000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number
}

export class CreateFeePackageRequestDto {
  @ApiProperty({ example: 'PAKET_PPDB_DAFTAR_ULANG', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code!: string

  @ApiProperty({ example: 'Paket Daftar Ulang PPDB', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxInstallmentSemesters?: number

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean

  @ApiProperty({ type: () => [FeePackageItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => FeePackageItemInputDto)
  items!: FeePackageItemInputDto[]
}

export class UpdateFeePackageRequestDto {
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

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null

  @ApiPropertyOptional({ minimum: 1 })
  @ValidateIf((_o, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxInstallmentSemesters?: number

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ type: () => [FeePackageItemInputDto] })
  @ValidateIf((_o, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => FeePackageItemInputDto)
  items?: FeePackageItemInputDto[]
}

export class FeePackageItemResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) feePackageId!: string
  @ApiProperty({ format: 'uuid' }) feeTypeId!: string
  @ApiProperty({ example: 900000 }) amount!: number
  @ApiProperty() sortOrder!: number
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(item: FeePackageItemRecord): FeePackageItemResponseDto {
    const dto = new FeePackageItemResponseDto()
    dto.id = item.id
    dto.feePackageId = item.feePackageId
    dto.feeTypeId = item.feeTypeId
    dto.amount = centsToNumber(item.amountCents)
    dto.sortOrder = item.sortOrder
    dto.createdAt = item.createdAt.toISOString()
    dto.updatedAt = item.updatedAt.toISOString()
    return dto
  }
}

export class FeePackageResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'PAKET_PPDB_DAFTAR_ULANG' }) code!: string
  @ApiProperty({ example: 'Paket Daftar Ulang PPDB' }) name!: string
  @ApiProperty({ type: String, nullable: true }) description!: string | null
  @ApiProperty({ example: 4 }) maxInstallmentSemesters!: number
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string
  @ApiProperty({ type: () => [FeePackageItemResponseDto] })
  items!: FeePackageItemResponseDto[]

  static fromDomain(entity: FeePackageRecord): FeePackageResponseDto {
    const dto = new FeePackageResponseDto()
    dto.id = entity.id
    dto.code = entity.code
    dto.name = entity.name
    dto.description = entity.description
    dto.maxInstallmentSemesters = entity.maxInstallmentSemesters
    dto.isActive = entity.isActive
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    dto.items = entity.items.map((item) =>
      FeePackageItemResponseDto.fromDomain(item),
    )
    return dto
  }
}
