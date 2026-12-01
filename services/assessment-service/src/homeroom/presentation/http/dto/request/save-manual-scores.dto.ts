import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator'

export class ManualScoreInputDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  enrollmentId!: string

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
}

export class SaveManualScoresDto {
  @ApiProperty({ type: () => [ManualScoreInputDto] })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ManualScoreInputDto)
  scores!: ManualScoreInputDto[]
}
