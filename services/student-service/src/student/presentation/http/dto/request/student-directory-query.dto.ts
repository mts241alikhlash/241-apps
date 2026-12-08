import { ApiPropertyOptional } from '@nestjs/swagger'
import { StudentStatusEnum } from '@mts241alikhlash/nest-core/domain'
import { Transform } from 'class-transformer'
import { IsEnum, IsOptional } from 'class-validator'

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

export class StudentDirectoryQueryDto {
  @ApiPropertyOptional({ enum: StudentStatusEnum })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(StudentStatusEnum)
  status?: StudentStatusEnum
}
