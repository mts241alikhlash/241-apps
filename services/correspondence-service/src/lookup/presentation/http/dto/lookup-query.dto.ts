import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator'
import {
  emptyToUndefined,
  optionalIntFromTransform,
} from '../../../../shared/presentation/http/dto-transforms.js'

export class SearchLookupQueryDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(100)
  search?: string

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 200 })
  @IsOptional()
  @Transform(optionalIntFromTransform)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number
}
