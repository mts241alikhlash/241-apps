import { ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger'
import { StudentStatusEnum as StudentStatus } from '@mts241alikhlash/nest-core/domain'
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator'
import {
  FAMILY_STATUSES,
  type FamilyStatus,
} from '../../../../domain/entities/student-biodata.js'
import { CreateStudentDto } from './create-student.dto.js'

export class UpdateStudentDto extends PartialType(
  PickType(CreateStudentDto, ['nis', 'nisn', 'gradeId'] as const),
) {
  @ApiPropertyOptional({
    enum: StudentStatus,
    description: 'Student status (ACTIVE, TRANSFERRED, DROPPED, GRADUATED)',
  })
  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  childOrder?: number | null

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  siblingCount?: number | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  previousSchoolName?: string | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  previousSchoolNpsn?: string | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  previousSchoolAddress?: string | null

  @ApiPropertyOptional({ enum: FAMILY_STATUSES, nullable: true })
  @IsOptional()
  @IsIn(FAMILY_STATUSES)
  familyStatus?: FamilyStatus | null

  @ApiPropertyOptional({ example: '2026-07-13', nullable: true })
  @IsOptional()
  @IsDateString()
  admittedAt?: string | null

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsUUID()
  admittedGradeId?: string | null
}
