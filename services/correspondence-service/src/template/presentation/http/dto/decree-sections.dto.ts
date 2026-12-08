import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import type {
  DecreeDecision,
  DecreeSections,
} from '../../../../shared/domain/decree-sections.policy.js'

export class DecreeDecisionDto {
  @ApiProperty({ example: 'KESATU', maxLength: 60 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  ordinal!: string

  @ApiProperty({ example: 'Membentuk Panitia Kegiatan.', maxLength: 4000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  content!: string

  static fromDomain(decision: DecreeDecision): DecreeDecisionDto {
    const dto = new DecreeDecisionDto()
    dto.ordinal = decision.ordinal
    dto.content = decision.content
    return dto
  }
}

export class DecreeSectionsDto {
  @ApiProperty({
    example: 'SURAT KEPUTUSAN KEPALA MADRASAH',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  headerTitle!: string

  @ApiProperty({ example: 'PEMBENTUKAN PANITIA KEGIATAN', maxLength: 500 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  aboutTitle!: string

  @ApiPropertyOptional({ type: [String], default: [] })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  @MaxLength(2000, { each: true })
  considering?: string[]

  @ApiPropertyOptional({ type: [String], default: [] })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  @MaxLength(2000, { each: true })
  recalling?: string[]

  @ApiPropertyOptional({ type: [String], default: [] })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  @MaxLength(2000, { each: true })
  noticing?: string[]

  @ApiProperty({ type: [DecreeDecisionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => DecreeDecisionDto)
  decisions!: DecreeDecisionDto[]

  @ApiPropertyOptional({ type: [String], default: [] })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  copies?: string[]

  static fromDomain(sections: DecreeSections): DecreeSectionsDto {
    const dto = new DecreeSectionsDto()
    dto.headerTitle = sections.headerTitle
    dto.aboutTitle = sections.aboutTitle
    dto.considering = [...sections.considering]
    dto.recalling = [...sections.recalling]
    dto.noticing = [...sections.noticing]
    dto.decisions = sections.decisions.map((decision) =>
      DecreeDecisionDto.fromDomain(decision),
    )
    dto.copies = [...sections.copies]
    return dto
  }
}

export function toDecreeSectionsDomain(
  dto: DecreeSectionsDto | null | undefined,
): DecreeSections | null | undefined {
  if (dto === undefined || dto === null) {
    return dto
  }
  return {
    headerTitle: dto.headerTitle,
    aboutTitle: dto.aboutTitle,
    considering: dto.considering ?? [],
    recalling: dto.recalling ?? [],
    noticing: dto.noticing ?? [],
    decisions: dto.decisions.map((decision) => ({
      ordinal: decision.ordinal,
      content: decision.content,
    })),
    copies: dto.copies ?? [],
  }
}
