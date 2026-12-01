import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator'

export class SubjectLayoutEntryDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  subjectId!: string

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  parentLabel?: string | null

  @ApiProperty({ type: Number, minimum: 0 })
  @IsInt()
  @Min(0)
  sortOrder!: number
}

export class SaveSubjectLayoutDto {
  @ApiProperty({ type: () => [SubjectLayoutEntryDto] })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => SubjectLayoutEntryDto)
  entries!: SubjectLayoutEntryDto[]
}

export class SubjectLayoutResponseDto {
  @ApiProperty({ type: () => [SubjectLayoutEntryDto] })
  data!: SubjectLayoutEntryDto[]
}
