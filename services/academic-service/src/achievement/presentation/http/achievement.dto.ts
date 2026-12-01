import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator'
import type { AchievementRow } from '../../application/achievement.use-cases.js'

export class AchievementSemesterQueryDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  semesterId!: string
}

export class AchievementLookupDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  semesterId!: string

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(2000)
  @IsUUID(undefined, { each: true })
  enrollmentIds!: string[]
}

export class SaveAchievementDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  enrollmentId!: string

  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  semesterId!: string

  @ApiProperty({ type: String, maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  fieldId?: string | null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  levelId?: string | null

  @ApiPropertyOptional({ type: String, maxLength: 50, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  rank?: string | null

  @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
  @IsOptional()
  @IsDateString()
  achievedOn?: string | null
}

export class AchievementDto {
  @ApiProperty({ type: String, format: 'uuid' }) id!: string
  @ApiProperty({ type: String, format: 'uuid' }) enrollmentId!: string
  @ApiProperty({ type: String, format: 'uuid' }) semesterId!: string
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: String, nullable: true }) fieldId!: string | null
  @ApiProperty({ type: String, nullable: true }) fieldName!: string | null
  @ApiProperty({ type: String, nullable: true }) levelId!: string | null
  @ApiProperty({ type: String, nullable: true }) levelName!: string | null
  @ApiProperty({ type: String, nullable: true }) rank!: string | null
  @ApiProperty({ type: String, nullable: true }) achievedOn!: string | null

  static of(row: AchievementRow): AchievementDto {
    return Object.assign(new AchievementDto(), row)
  }
}

export class AchievementListResponseDto {
  @ApiProperty({ type: () => [AchievementDto] }) data!: AchievementDto[]
}
