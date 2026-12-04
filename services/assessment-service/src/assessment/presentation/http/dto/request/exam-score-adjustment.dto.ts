import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator'

export class ExamScoreAdjustmentScopeDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  classroomId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  subjectId!: string

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  semesterId!: string

  @ApiProperty({ maxLength: 200 })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  examTitle!: string

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  eventName?: string

  @ApiPropertyOptional({ enum: ['MIDTERM', 'FINAL'] })
  @IsOptional()
  @IsIn(['MIDTERM', 'FINAL'])
  examType?: string
}

export class ExamScoreAdjustmentInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  studentId!: string

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  adjustedScore?: number | null
}

export class SaveExamScoreAdjustmentsDto extends ExamScoreAdjustmentScopeDto {
  @ApiProperty({ type: () => [ExamScoreAdjustmentInputDto] })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ExamScoreAdjustmentInputDto)
  scores!: ExamScoreAdjustmentInputDto[]
}

export class ExamScoreAdjustmentRowDto {
  @ApiProperty({ format: 'uuid' }) enrollmentId!: string
  @ApiProperty({ format: 'uuid' }) studentId!: string
  @ApiProperty({ type: Number, nullable: true }) originalScore!: number | null
  @ApiProperty({ type: Number, nullable: true }) adjustedScore!: number | null
}

export class ExamScoreAdjustmentsResponseDto {
  @ApiProperty() canEdit!: boolean
  @ApiProperty({ type: [ExamScoreAdjustmentRowDto] })
  rows!: ExamScoreAdjustmentRowDto[]
}
