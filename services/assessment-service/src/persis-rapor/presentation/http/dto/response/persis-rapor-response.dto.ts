import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  PREDICATE_LETTERS,
  RAPOR_GROUP_CODES,
  type PersisRaporPrintData,
  type PersisRaporSettings,
  type ScalePredicate,
  type SubjectLayoutEntry,
} from '../../../../domain/persis-rapor.types.js'

export class ScaleBandResponseDto {
  @ApiProperty({ type: Number }) minScore!: number
  @ApiProperty({ enum: PREDICATE_LETTERS }) letter!: ScalePredicate
  @ApiProperty({ type: String }) label!: string
}

export class PersisRaporSettingsResponseDto {
  @ApiPropertyOptional({ type: String, nullable: true }) schoolAddress!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) principalName!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) principalNiat!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) homeroomName!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) homeroomNiat!:
    string | null
  @ApiProperty({ type: () => [ScaleBandResponseDto] })
  subjectScale!: ScaleBandResponseDto[]
  @ApiProperty({ type: () => [ScaleBandResponseDto] })
  conductScale!: ScaleBandResponseDto[]

  static fromDomain(
    domain: PersisRaporSettings,
  ): PersisRaporSettingsResponseDto {
    return { ...domain }
  }
}

export class SubjectLayoutEntryResponseDto {
  @ApiProperty({ type: String, format: 'uuid' }) subjectId!: string
  @ApiProperty({ enum: RAPOR_GROUP_CODES })
  groupCode!: (typeof RAPOR_GROUP_CODES)[number]
  @ApiPropertyOptional({ type: String, nullable: true }) parentLabel!:
    string | null
  @ApiProperty({ type: Number }) sortOrder!: number
}

export class SubjectLayoutResponseDto {
  @ApiProperty({ type: () => [SubjectLayoutEntryResponseDto] })
  entries!: SubjectLayoutEntryResponseDto[]

  static fromDomain(entries: SubjectLayoutEntry[]): SubjectLayoutResponseDto {
    return { entries }
  }
}

export class PersisRaporDataResponseDto {
  @ApiProperty({ type: String, format: 'uuid' }) classroomId!: string
  @ApiProperty({ type: String, format: 'uuid' }) semesterId!: string
  @ApiProperty({ type: Boolean }) isEvenSemester!: boolean
  @ApiProperty({ type: Object, description: 'Settings used for the print' })
  settings!: PersisRaporSettingsResponseDto
  @ApiProperty({
    type: Object,
    isArray: true,
    description: 'One printed rapor per student',
  })
  students!: PersisRaporPrintData['students']

  static fromDomain(domain: PersisRaporPrintData): PersisRaporDataResponseDto {
    return { ...domain }
  }
}
