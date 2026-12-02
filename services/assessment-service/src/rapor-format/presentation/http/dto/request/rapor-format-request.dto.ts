import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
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
  type ScalePredicate,
} from '../../../../domain/rapor-format.types.js'

const SCALE_MAX_BANDS = 12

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
  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  printPlace?: string | null

  @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
  @IsOptional()
  @IsDateString()
  printDate?: string | null

  @ApiProperty({ type: () => [ScaleBandDto] })
  @IsArray()
  @ArrayMaxSize(SCALE_MAX_BANDS)
  @ValidateNested({ each: true })
  @Type(() => ScaleBandDto)
  conductScale!: ScaleBandDto[]
}

export const RAPOR_PRINT_PARTS = [
  'nilai',
  'rapor',
  'rekap',
  'identitas',
  'sampul',
] as const
export type RaporPrintPart = (typeof RAPOR_PRINT_PARTS)[number]

export class RaporFormatQueryDto {
  @ApiPropertyOptional({
    enum: RAPOR_PRINT_PARTS,
    description: 'Which document to print; defaults to rapor',
  })
  @IsOptional()
  @IsIn(RAPOR_PRINT_PARTS)
  part?: RaporPrintPart

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'Defaults to the active semester',
  })
  @IsOptional()
  @IsUUID()
  semesterId?: string
}
