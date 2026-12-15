import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsBoolean, IsOptional, IsUUID } from 'class-validator'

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

export class HomeroomClassroomsQueryDto extends HomeroomSemesterQueryDto {
  @ApiPropertyOptional({
    type: Boolean,
    description: 'Return only classrooms directly supervised by the caller',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === undefined ? undefined : value === true || value === 'true',
  )
  @IsBoolean()
  mineOnly?: boolean
}
