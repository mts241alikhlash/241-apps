import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, type TransformFnParams } from 'class-transformer'
import {
  IsBoolean,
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
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  LETTER_LAYOUT_TYPES,
  type LetterLayoutType,
} from '../../../../shared/domain/enums.js'

function emptyToNull({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return null
  }
  return value
}

function optionalIntFromTransform(params: TransformFnParams): unknown {
  const source = params.obj as Record<string, unknown> | undefined
  const raw =
    source && typeof params.key === 'string' ? source[params.key] : undefined
  if (raw === undefined) {
    return undefined
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    return trimmed === '' ? undefined : Number(trimmed)
  }
  return raw
}

export class ListCategoriesQueryDto {
  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Transform(optionalIntFromTransform)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  includeInactive?: boolean
}

export class CreateCategoryRequestDto {
  @ApiProperty({ example: 'Tugas', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string

  @ApiProperty({ example: 'STug', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code!: string

  @ApiPropertyOptional({
    enum: LETTER_LAYOUT_TYPES,
    default: 'FORMAL_LETTER',
  })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(LETTER_LAYOUT_TYPES)
  defaultLayout?: LetterLayoutType

  @ApiPropertyOptional({ type: String, maxLength: 120, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(120)
  numberPattern?: string | null

  @ApiPropertyOptional({ default: 3, minimum: 1, maximum: 8 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(8)
  sequencePadding?: number

  @ApiPropertyOptional({ type: String, maxLength: 300, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  description?: string | null

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: 9999 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(9999)
  sortOrder?: number
}

export class UpdateCategoryRequestDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string

  @ApiPropertyOptional({ maxLength: 30 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code?: string

  @ApiPropertyOptional({ enum: LETTER_LAYOUT_TYPES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(LETTER_LAYOUT_TYPES)
  defaultLayout?: LetterLayoutType

  @ApiPropertyOptional({ type: String, maxLength: 120, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(120)
  numberPattern?: string | null

  @ApiPropertyOptional({ minimum: 1, maximum: 8 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(8)
  sequencePadding?: number

  @ApiPropertyOptional({ type: String, maxLength: 300, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  description?: string | null

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({ minimum: 0, maximum: 9999 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(9999)
  sortOrder?: number
}

export class SetCategorySequenceRequestDto {
  @ApiPropertyOptional({ example: 2026 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  @ApiProperty({ example: 22, minimum: 0, maximum: 999999 })
  @IsInt()
  @Min(0)
  @Max(999999)
  lastNumber!: number
}
