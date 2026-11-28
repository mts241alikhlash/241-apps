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
  KENAIKAN_STATUSES,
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
  predicate?: (typeof PREDICATE_LETTERS)[number] | null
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
  kelakuanIbadah?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  kelakuanAkhlaq?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  kerajinan?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  kedisiplinan?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  kerapihan?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ enum: PREDICATE_LETTERS, nullable: true })
  @IsOptional()
  @IsIn(PREDICATE_LETTERS)
  kebersihan?: (typeof PREDICATE_LETTERS)[number] | null

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sakit?: number | null

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  ijin?: number | null

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  alpa?: number | null

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: HOMEROOM_NOTE_MAX_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(HOMEROOM_NOTE_MAX_LENGTH)
  catatanWaliKelas?: string | null

  @ApiPropertyOptional({ enum: KENAIKAN_STATUSES, nullable: true })
  @IsOptional()
  @IsIn(KENAIKAN_STATUSES)
  kenaikanStatus?: (typeof KENAIKAN_STATUSES)[number] | null

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: HOMEROOM_TARGET_MAX_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(HOMEROOM_TARGET_MAX_LENGTH)
  kenaikanTarget?: string | null

  toInput(): SaveHomeroomStudentInput {
    return {
      enrollmentId: this.enrollmentId,
      extracurriculars: (this.extracurriculars ?? []).map((item) => ({
        name: item.name,
        score: item.score ?? null,
        predicate: item.predicate ?? null,
      })),
      kelakuanIbadah: this.kelakuanIbadah ?? null,
      kelakuanAkhlaq: this.kelakuanAkhlaq ?? null,
      kerajinan: this.kerajinan ?? null,
      kedisiplinan: this.kedisiplinan ?? null,
      kerapihan: this.kerapihan ?? null,
      kebersihan: this.kebersihan ?? null,
      sakit: this.sakit ?? null,
      ijin: this.ijin ?? null,
      alpa: this.alpa ?? null,
      catatanWaliKelas: this.catatanWaliKelas ?? null,
      kenaikanStatus: this.kenaikanStatus ?? null,
      kenaikanTarget: this.kenaikanTarget ?? null,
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
