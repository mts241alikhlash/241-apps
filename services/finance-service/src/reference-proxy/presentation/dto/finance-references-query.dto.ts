import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator'
import {
  ADMISSION_STATUS_FILTERS,
  type AdmissionStatusFilter,
} from '../../../platform/admission-lookup/admission-lookup.port.js'
import {
  STUDENT_STATUS_FILTERS,
  type StudentStatusFilter,
} from '../../../platform/student-lookup/student-lookup.port.js'

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const toOptionalNumber = ({
  obj,
  key,
}: {
  obj: Record<string, unknown>
  key: string
}) => {
  const raw = obj[key]
  if (raw === undefined || raw === null) return undefined
  if (typeof raw === 'string' && raw.trim() === '') return undefined
  return Number(raw)
}

export class ListClassroomsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  academicYearId?: string

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  gradeId?: string
}

export class SearchStudentsQueryDto {
  @ApiPropertyOptional({ description: 'Search by name, NIS, or NISN' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  search?: string

  @ApiPropertyOptional({ enum: STUDENT_STATUS_FILTERS })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(STUDENT_STATUS_FILTERS)
  status?: StudentStatusFilter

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
  @Transform(toOptionalNumber)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number
}

export class SearchApplicantsQueryDto {
  @ApiPropertyOptional({
    description: 'Search by name, registration number, or email',
  })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  search?: string

  @ApiPropertyOptional({ enum: ADMISSION_STATUS_FILTERS })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(ADMISSION_STATUS_FILTERS)
  status?: AdmissionStatusFilter

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  waveId?: string

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 1000 })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number
}
