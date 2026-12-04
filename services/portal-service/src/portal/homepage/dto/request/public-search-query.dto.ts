import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString, MaxLength } from 'class-validator'

export class PublicSearchQueryDto {
  @ApiPropertyOptional({
    description: 'Search query (minimum 2 characters for results)',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string
}
