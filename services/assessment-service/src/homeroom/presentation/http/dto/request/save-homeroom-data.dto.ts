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
  HOMEROOM_EXTRACURRICULAR_MAX,
  HOMEROOM_NAME_MAX_LENGTH,
  HOMEROOM_NOTE_MAX_LENGTH,
  HOMEROOM_TARGET_MAX_LENGTH,
} from '../../../../constants/homeroom.constants.js'
import {
  PROMOTION_STATUSES,
  PREDICATE_LETTERS,
} from '../../../../domain/homeroom-record.types.js'
import type { SaveHomeroomStudentInput } from '../../../../application/use-cases/save-homeroom-data/save-homeroom-data.input.js'

export class HomeroomExtracurricularDto {
  @ApiProperty({ type: String, maxLength: HOMEROOM_NAME_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(HOMEROOM_NAME_MAX_LENGTH)
  name!: string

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
  score?: number | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  grade?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null
}

export class HomeroomStudentInputDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  enrollmentId!: string

  @ApiPropertyOptional({ type: () => [HomeroomExtracurricularDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(HOMEROOM_EXTRACURRICULAR_MAX)
  @ValidateNested({ each: true })
  @Type(() => HomeroomExtracurricularDto)
  extracurriculars?: HomeroomExtracurricularDto[]

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  worshipConduct?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  moralConduct?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  diligence?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  discipline?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  neatness?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  cleanliness?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sickDays?: number | null

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  excusedDays?: number | null

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  absentDays?: number | null

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: HOMEROOM_NOTE_MAX_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(HOMEROOM_NOTE_MAX_LENGTH)
  homeroomNote?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  cocurricularNote?: string | null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  parentNote?: string | null

  @ApiPropertyOptional({ enum: PROMOTION_STATUSES, nullable: true })
  @IsOptional()
  @IsIn(PROMOTION_STATUSES)
  promotionStatus?: (typeof PROMOTION_STATUSES)[number] | null

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: HOMEROOM_TARGET_MAX_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(HOMEROOM_TARGET_MAX_LENGTH)
  promotionTarget?: string | null

  toInput(): SaveHomeroomStudentInput {
    return {
      enrollmentId: this.enrollmentId,
      extracurriculars: (this.extracurriculars ?? []).map((item) => ({
        name: item.name,
        score: item.score ?? null,
        grade: item.grade ?? null,
        description: item.description ?? null,
      })),
      worshipConduct: this.worshipConduct ?? null,
      moralConduct: this.moralConduct ?? null,
      diligence: this.diligence ?? null,
      discipline: this.discipline ?? null,
      neatness: this.neatness ?? null,
      cleanliness: this.cleanliness ?? null,
      sickDays: this.sickDays ?? null,
      excusedDays: this.excusedDays ?? null,
      absentDays: this.absentDays ?? null,
      homeroomNote: this.homeroomNote ?? null,
      cocurricularNote: this.cocurricularNote ?? null,
      parentNote: this.parentNote ?? null,
      promotionStatus: this.promotionStatus ?? null,
      promotionTarget: this.promotionTarget ?? null,
    }
  }
}

export class SaveHomeroomDataDto {
  @ApiProperty({ type: () => [HomeroomStudentInputDto] })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => HomeroomStudentInputDto)
  students!: HomeroomStudentInputDto[]
}
