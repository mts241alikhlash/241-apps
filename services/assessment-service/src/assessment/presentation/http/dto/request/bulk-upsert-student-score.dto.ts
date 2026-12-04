import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator'

export class BulkStudentScoreRecordDto {
  @ApiProperty() @IsUUID() @IsNotEmpty() enrollmentId: string
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000)
  score?: number
  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description:
      'Changes the score over the original instead of replacing it; the original stays. Null removes the change',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000)
  adjustedScore?: number | null
  @ApiPropertyOptional() @IsOptional() @IsString() note?: string
}

export class BulkUpsertStudentScoreDto {
  @ApiProperty() @IsUUID() @IsNotEmpty() assessmentItemId: string
  @ApiProperty({ type: [BulkStudentScoreRecordDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BulkStudentScoreRecordDto)
  records: BulkStudentScoreRecordDto[]
}
