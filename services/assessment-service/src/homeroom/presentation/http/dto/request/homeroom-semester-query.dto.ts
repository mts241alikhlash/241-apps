import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsUUID } from 'class-validator'

export class HomeroomSemesterQueryDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'Defaults to the active semester',
  })
  @IsOptional()
  @IsUUID()
  semesterId?: string
}
