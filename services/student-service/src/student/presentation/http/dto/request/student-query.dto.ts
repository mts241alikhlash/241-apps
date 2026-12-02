import { ApiPropertyOptional } from '@nestjs/swagger'
import { StudentStatusEnum as StudentStatus } from '@mts241alikhlash/nest-core/domain'
import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator'
import { PaginationQueryDto } from '@mts241alikhlash/nest-core/dto'
import { toBooleanFromTransform } from '@mts241alikhlash/nest-core/validators'
import {
  STUDENT_SORT_KEYS,
  type StudentSortKey,
  type StudentSortOrder,
} from '../../../../domain/entities/student-sort.js'

export class StudentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by name, NIS, or NISN' })
  @IsOptional()
  @IsString()
  search?: string

  @ApiPropertyOptional({
    description:
      'Filter by semester ID — shows students enrolled in that semester',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  semesterId?: string

  @ApiPropertyOptional({
    description: 'Filter by class ID via enrollment',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  classroomId?: string

  @ApiPropertyOptional({
    enum: StudentStatus,
    description: 'Filter by student status',
  })
  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus

  @ApiPropertyOptional({
    description: 'Filter by active status (user.isActive)',
  })
  @IsOptional()
  @Transform(toBooleanFromTransform)
  @IsBoolean()
  isActive?: boolean

  @ApiPropertyOptional({
    enum: STUDENT_SORT_KEYS,
    description: 'Column to sort by; grade sorts by level',
  })
  @IsOptional()
  @IsIn(STUDENT_SORT_KEYS)
  sortBy?: StudentSortKey

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: StudentSortOrder
}
