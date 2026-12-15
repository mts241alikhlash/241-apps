import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator'
import {
  EXTRACURRICULAR_GRADES,
  type ExtracurricularGrade,
  type ExtracurricularScoreRow,
  type ExtracurricularScoreSummary,
} from '../../application/extracurricular.use-cases.js'

export class ExtracurricularSemesterQueryDto {
  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  semesterId?: string
}

export class ExtracurricularListQueryDto extends ExtracurricularSemesterQueryDto {
  @ApiPropertyOptional({
    type: Boolean,
    description:
      'Return only extracurriculars directly supervised by the caller',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === undefined ? undefined : value === true || value === 'true',
  )
  @IsBoolean()
  mineOnly?: boolean
}

export class ExtracurricularScoreInputDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  enrollmentId!: string

  @ApiPropertyOptional({ enum: EXTRACURRICULAR_GRADES, nullable: true })
  @IsOptional()
  @IsIn(EXTRACURRICULAR_GRADES)
  grade?: ExtracurricularGrade | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null
}

export class SaveExtracurricularScoresDto {
  @ApiProperty({ type: () => [ExtracurricularScoreInputDto] })
  @IsArray()
  @ArrayMaxSize(2000)
  @ValidateNested({ each: true })
  @Type(() => ExtracurricularScoreInputDto)
  scores!: ExtracurricularScoreInputDto[]
}

export class ExtracurricularScoreSummaryDto {
  @ApiProperty({ type: String, format: 'uuid' }) id!: string
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: Number }) memberCount!: number
  @ApiProperty({ type: Number }) scoredCount!: number
  @ApiProperty({ type: Boolean }) canManage!: boolean

  static of(row: ExtracurricularScoreSummary): ExtracurricularScoreSummaryDto {
    return Object.assign(new ExtracurricularScoreSummaryDto(), row)
  }
}

export class ExtracurricularScoreSummaryListResponseDto {
  @ApiProperty({ type: () => [ExtracurricularScoreSummaryDto] })
  data!: ExtracurricularScoreSummaryDto[]
}

export class ExtracurricularScoreDto {
  @ApiProperty({ type: String, format: 'uuid' }) enrollmentId!: string
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNisn!: string | null
  @ApiProperty({ type: String, nullable: true }) studentGender!: string | null
  @ApiProperty({ type: String, nullable: true }) classroomCode!: string | null
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty({ enum: EXTRACURRICULAR_GRADES, nullable: true })
  grade!: ExtracurricularGrade | null
  @ApiProperty({ type: String, nullable: true }) description!: string | null

  static of(row: ExtracurricularScoreRow): ExtracurricularScoreDto {
    return Object.assign(new ExtracurricularScoreDto(), row)
  }
}

export class ExtracurricularScoreListResponseDto {
  @ApiProperty({ type: () => [ExtracurricularScoreDto] })
  data!: ExtracurricularScoreDto[]
}
