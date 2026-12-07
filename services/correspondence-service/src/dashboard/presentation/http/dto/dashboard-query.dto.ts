import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsInt, IsOptional, Max, Min } from 'class-validator'
import { optionalIntFromTransform } from '../../../../shared/presentation/http/dto-transforms.js'

export class DashboardQueryDto {
  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Transform(optionalIntFromTransform)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number
}
