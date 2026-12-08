import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsDateString,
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
import {
  LETTER_LAYOUT_TYPES,
  type LetterLayoutType,
  OUTGOING_LETTER_MODES,
  type OutgoingLetterMode,
} from '../../../../shared/domain/enums.js'
import { DecreeSectionsDto } from '../../../../template/presentation/http/dto/decree-sections.dto.js'
import { emptyToNull } from './dto-transforms.js'

export class UpdateOutgoingLetterRequestDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsUUID('4')
  categoryId?: string

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUUID('4')
  templateId?: string | null

  @ApiPropertyOptional({ enum: OUTGOING_LETTER_MODES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(OUTGOING_LETTER_MODES)
  mode?: OutgoingLetterMode

  @ApiPropertyOptional({ enum: LETTER_LAYOUT_TYPES })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsIn(LETTER_LAYOUT_TYPES)
  layoutType?: LetterLayoutType

  @ApiPropertyOptional({ example: '2026-12-07' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsDateString()
  letterDate?: string

  @ApiPropertyOptional({ type: String, maxLength: 80, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(80)
  hijriDateText?: string | null

  @ApiPropertyOptional({ maxLength: 80 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  city?: string

  @ApiPropertyOptional({ maxLength: 300 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @MaxLength(300)
  subject?: string

  @ApiPropertyOptional({ type: String, maxLength: 255, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(255)
  recipientSummary?: string | null

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  attachmentLabel?: string

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  showRecipientBlock?: boolean

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  recipientHtml?: string | null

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

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  bodyHtml?: string | null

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

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUUID('4')
  signerId?: string | null

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  useDigitalSignature?: boolean

  @ApiPropertyOptional()
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  useDigitalStamp?: boolean

  @ApiPropertyOptional({ type: String, maxLength: 20, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(20)
  subjectEntityType?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUUID('4')
  subjectEntityId?: string | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  notes?: string | null
}
