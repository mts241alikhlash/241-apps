import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  LETTER_LAYOUT_TYPES,
  type LetterLayoutType,
  TEMPLATE_ENTITY_SOURCES,
  type TemplateEntitySource,
} from '../../../../shared/domain/enums.js'
import { DecreeSectionsDto } from './decree-sections.dto.js'

function emptyToNull({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return null
  }
  return value
}

function emptyToUndefined({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined
  }
  return value
}

export class ListTemplatesQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID('4')
  categoryId?: string

  @ApiPropertyOptional({ enum: LETTER_LAYOUT_TYPES })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(LETTER_LAYOUT_TYPES)
  layoutType?: LetterLayoutType

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  includeInactive?: boolean

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(150)
  search?: string
}

export class CreateTemplateRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  categoryId!: string

  @ApiProperty({ example: 'Pemberitahuan Umum', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiProperty({ enum: LETTER_LAYOUT_TYPES })
  @IsIn(LETTER_LAYOUT_TYPES)
  layoutType!: LetterLayoutType

  @ApiPropertyOptional({ enum: TEMPLATE_ENTITY_SOURCES, default: 'NONE' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(TEMPLATE_ENTITY_SOURCES)
  entitySource?: TemplateEntitySource

  @ApiProperty({ example: 'Pemberitahuan Kegiatan Madrasah', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  defaultSubject!: string

  @ApiPropertyOptional({ default: '-', maxLength: 100 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  defaultAttachmentLabel?: string

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showRecipientBlock?: boolean

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  defaultRecipientHtml?: string | null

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

  @ApiPropertyOptional({ default: '' })
  @ValidateIf(
    (obj: CreateTemplateRequestDto, value: unknown) =>
      value !== undefined || obj.layoutType !== 'DECREE',
  )
  @IsString()
  bodyHtml?: string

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

  @ApiPropertyOptional({ default: true })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}

export class UpdateTemplateRequestDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsUUID('4')
  categoryId?: string

  @ApiPropertyOptional({ maxLength: 150 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string

  @ApiPropertyOptional({ enum: LETTER_LAYOUT_TYPES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(LETTER_LAYOUT_TYPES)
  layoutType?: LetterLayoutType

  @ApiPropertyOptional({ enum: TEMPLATE_ENTITY_SOURCES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(TEMPLATE_ENTITY_SOURCES)
  entitySource?: TemplateEntitySource

  @ApiPropertyOptional({ maxLength: 255 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  defaultSubject?: string

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  defaultAttachmentLabel?: string

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showRecipientBlock?: boolean

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  defaultRecipientHtml?: string | null

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showBasmalah?: boolean

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showHijriDate?: boolean

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showClosingMotto?: boolean

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  bodyHtml?: string

  @ApiPropertyOptional({ type: DecreeSectionsDto, nullable: true })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => DecreeSectionsDto)
  decreeSections?: DecreeSectionsDto | null

  @ApiPropertyOptional()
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

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean
}
