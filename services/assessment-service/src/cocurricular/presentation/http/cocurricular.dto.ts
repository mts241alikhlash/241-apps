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
  MinLength,
  ValidateNested,
} from 'class-validator'
import {
  COCURRICULAR_DIMENSIONS,
  COCURRICULAR_LEVELS,
  type CocurricularLevel,
} from '../../cocurricular.constants.js'
import type {
  CocurricularClassroom,
  CocurricularDetail,
} from '../../application/cocurricular.use-cases.js'

export class CocurricularSemesterQueryDto {
  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  semesterId?: string
}

export class CocurricularClassroomsQueryDto extends CocurricularSemesterQueryDto {
  @ApiPropertyOptional({
    type: Boolean,
    description: 'Return only classrooms directly assigned to the caller',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === undefined ? undefined : value === true || value === 'true',
  )
  @IsBoolean()
  mineOnly?: boolean
}

export class CreateActivityDto {
  @ApiProperty({ type: String })
  @IsString()
  @MaxLength(60)
  dimension!: string

  @ApiProperty({ type: String, maxLength: 255 })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  description!: string
}

export class UpdateActivityDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  dimension?: string

  @ApiPropertyOptional({ type: String, maxLength: 255 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  description?: string
}

export class LevelInputDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  enrollmentId!: string

  @ApiProperty({ enum: COCURRICULAR_LEVELS, nullable: true })
  @IsOptional()
  @IsIn(COCURRICULAR_LEVELS)
  level!: CocurricularLevel | null
}

export class SaveLevelsDto {
  @ApiProperty({ type: () => [LevelInputDto] })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => LevelInputDto)
  scores!: LevelInputDto[]
}

export class SetTeachersDto {
  @ApiProperty({ type: [String], format: 'uuid' })
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('all', { each: true })
  employeeIds!: string[]
}

export class CocurricularClassroomDto implements CocurricularClassroom {
  @ApiProperty({ type: String }) id!: string
  @ApiProperty({ type: String }) code!: string
  @ApiProperty({ type: String, nullable: true }) gradeId!: string | null
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty({ type: Number, nullable: true }) gradeLevel!: number | null
  @ApiProperty({ type: Number }) activityCount!: number
  @ApiProperty({ type: Boolean }) canManage!: boolean
}

export class CocurricularClassroomListResponseDto {
  @ApiProperty({ type: () => [CocurricularClassroomDto] })
  data!: CocurricularClassroomDto[]
}

export class CocurricularActivityDto {
  @ApiProperty({ type: String }) id!: string
  @ApiProperty({ type: String }) dimension!: string
  @ApiProperty({ type: String }) description!: string
  @ApiProperty({ type: Boolean }) canEdit!: boolean
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  submittedAt!: string | null
  @ApiProperty({ type: Boolean }) hasUnsentChanges!: boolean
}

export class CocurricularStudentDto {
  @ApiProperty({ type: String }) enrollmentId!: string
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNisn!: string | null
  @ApiProperty({ type: String, nullable: true }) studentGender!: string | null
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string', enum: [...COCURRICULAR_LEVELS] },
    description: 'Level per activity id; a missing key means not yet scored',
  })
  levels!: Record<string, CocurricularLevel>
}

export class CocurricularDetailDto {
  @ApiProperty({ type: String }) classroomId!: string
  @ApiProperty({ type: String }) semesterId!: string
  @ApiProperty({ type: Boolean }) canManage!: boolean
  @ApiProperty({ type: Boolean }) isLocked!: boolean
  @ApiProperty({ type: () => [CocurricularActivityDto] })
  activities!: CocurricularActivityDto[]
  @ApiProperty({ type: () => [CocurricularStudentDto] })
  students!: CocurricularStudentDto[]

  static of(detail: CocurricularDetail): CocurricularDetailDto {
    return Object.assign(new CocurricularDetailDto(), detail)
  }
}

export class CocurricularDetailResponseDto {
  @ApiProperty({ type: () => CocurricularDetailDto })
  data!: CocurricularDetailDto
}

export class CocurricularDimensionDto {
  @ApiProperty({ type: String }) group!: string
  @ApiProperty({ type: String }) label!: string
}

export class CocurricularDimensionListResponseDto {
  @ApiProperty({ type: () => [CocurricularDimensionDto] })
  data!: CocurricularDimensionDto[]

  static all(): CocurricularDimensionListResponseDto {
    return { data: COCURRICULAR_DIMENSIONS.map((d) => ({ ...d })) }
  }
}

export class CocurricularTeachersResponseDto {
  @ApiProperty({ type: [String] })
  data!: string[]
}
