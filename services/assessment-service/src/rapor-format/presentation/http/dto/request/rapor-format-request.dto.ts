import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator'
import {
  PREDICATE_LETTERS,
  RAPOR_GROUP_CODES,
  type ScalePredicate,
} from '../../../../domain/rapor-format.types.js'

const SCALE_MAX_BANDS = 12
const TEXT_MAX = 120

export class ScaleBandDto {
  @ApiProperty({ type: Number, minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  minScore!: number

  @ApiProperty({ enum: PREDICATE_LETTERS })
  @IsIn(PREDICATE_LETTERS)
  letter!: ScalePredicate

  @ApiProperty({ type: String, maxLength: 60 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  label!: string
}

export class SaveRaporFormatSettingsDto {
  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  schoolAddress?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: TEXT_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(TEXT_MAX)
  principalName?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  principalNiat?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: TEXT_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(TEXT_MAX)
  homeroomName?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  homeroomNiat?: string | null

  @ApiProperty({ type: () => [ScaleBandDto] })
  @IsArray()
  @ArrayMaxSize(SCALE_MAX_BANDS)
  @ValidateNested({ each: true })
  @Type(() => ScaleBandDto)
  subjectScale!: ScaleBandDto[]

  @ApiProperty({ type: () => [ScaleBandDto] })
  @IsArray()
  @ArrayMaxSize(SCALE_MAX_BANDS)
  @ValidateNested({ each: true })
  @Type(() => ScaleBandDto)
  conductScale!: ScaleBandDto[]
}

export class SubjectLayoutEntryDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  subjectId!: string

  @ApiProperty({ enum: RAPOR_GROUP_CODES })
  @IsIn(RAPOR_GROUP_CODES)
  groupCode!: (typeof RAPOR_GROUP_CODES)[number]

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: TEXT_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(TEXT_MAX)
  parentLabel?: string | null

  @ApiProperty({ type: Number, minimum: 0, maximum: 9999 })
  @IsInt()
  @Min(0)
  @Max(9999)
  sortOrder!: number
}

export class SaveSubjectLayoutDto {
  @ApiProperty({ type: () => [SubjectLayoutEntryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubjectLayoutEntryDto)
  entries!: SubjectLayoutEntryDto[]
}

export class RaporFormatQueryDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'Defaults to the active semester',
  })
  @IsOptional()
  @IsUUID()
  semesterId?: string
}
