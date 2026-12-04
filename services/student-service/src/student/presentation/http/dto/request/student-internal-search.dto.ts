import { ApiPropertyOptional } from '@nestjs/swagger'
import { StudentStatusEnum } from '@mts241alikhlash/nest-core/domain'
import { Transform } from 'class-transformer'
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator'

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

export class StudentInternalSearchQueryDto {
  @ApiPropertyOptional({ description: 'Search by name, NIS, or NISN' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  search?: string

  @ApiPropertyOptional({ enum: StudentStatusEnum })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(StudentStatusEnum)
  status?: StudentStatusEnum

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  gradeId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  classroomId?: string

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 1000 })
  @IsOptional()
  @Transform(({ obj, key }) => {
    const raw = (obj as Record<string, unknown>)[key]
    return raw === '' || raw === undefined ? undefined : Number(raw)
  })
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number
}
