import { ApiProperty } from '@nestjs/swagger'
import type {
  AcademicYearRef,
  ClassroomRef,
  GradeRef,
  SemesterRef,
} from '../../../platform/academic-lookup/academic-lookup.port.js'
import type { AdmissionApplicationRef } from '../../../platform/admission-lookup/admission-lookup.port.js'
import {
  STUDENT_STATUS_FILTERS,
  type StudentLookupRef,
  type StudentStatusFilter,
} from '../../../platform/student-lookup/student-lookup.port.js'

export class AcademicYearRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: '2026/2027' }) name!: string
  @ApiProperty() isActive!: boolean

  static fromDomain(
    entity: AcademicYearRef,
    isActive = false,
  ): AcademicYearRefResponseDto {
    const dto = new AcademicYearRefResponseDto()
    dto.id = entity.id
    dto.name = entity.name
    dto.isActive = isActive
    return dto
  }
}

export class SemesterRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) academicYearId!: string
  @ApiProperty({ type: String, nullable: true })
  academicYearName!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  typeId!: string | null
  @ApiProperty({ type: String, nullable: true }) typeName!: string | null
  @ApiProperty() isActive!: boolean
  @ApiProperty({ type: String, nullable: true, example: '2026-07-13' })
  startDate!: string | null
  @ApiProperty({ type: String, nullable: true, example: '2026-12-19' })
  endDate!: string | null
  @ApiProperty() sequence!: number

  static fromDomain(entity: SemesterRef): SemesterRefResponseDto {
    const dto = new SemesterRefResponseDto()
    dto.id = entity.id
    dto.academicYearId = entity.academicYearId
    dto.academicYearName = entity.academicYearName
    dto.typeId = entity.typeId
    dto.typeName = entity.typeName
    dto.isActive = entity.isActive
    dto.startDate = entity.startDate
    dto.endDate = entity.endDate
    dto.sequence = entity.sequence
    return dto
  }
}

export class GradeRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 7 }) level!: number
  @ApiProperty({ type: String, nullable: true, example: 'Kelas VII' })
  name!: string | null

  static fromDomain(entity: GradeRef): GradeRefResponseDto {
    const dto = new GradeRefResponseDto()
    dto.id = entity.id
    dto.level = entity.level
    dto.name = entity.name
    return dto
  }
}

export class ClassroomRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: '7A' }) code!: string
  @ApiProperty({ type: String, nullable: true, example: 'VII A' })
  name!: string | null
  @ApiProperty({ format: 'uuid' }) gradeId!: string
  @ApiProperty({ format: 'uuid' }) academicYearId!: string
  @ApiProperty({ example: 32 }) capacity!: number
  @ApiProperty({ type: Number, nullable: true, example: 7 })
  gradeLevel!: number | null
  @ApiProperty({ type: String, nullable: true, example: 'Kelas VII' })
  gradeName!: string | null

  static fromDomain(entity: ClassroomRef): ClassroomRefResponseDto {
    const dto = new ClassroomRefResponseDto()
    dto.id = entity.id
    dto.code = entity.code
    dto.name = entity.name
    dto.gradeId = entity.gradeId
    dto.academicYearId = entity.academicYearId
    dto.capacity = entity.capacity
    dto.gradeLevel = entity.gradeLevel
    dto.gradeName = entity.gradeName
    return dto
  }
}

export class StudentRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty() nis!: string
  @ApiProperty() nisn!: string
  @ApiProperty({ enum: STUDENT_STATUS_FILTERS }) status!: StudentStatusFilter
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  gradeId!: string | null
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty({ type: String, nullable: true }) fullName!: string | null

  static fromDomain(entity: StudentLookupRef): StudentRefResponseDto {
    const dto = new StudentRefResponseDto()
    dto.id = entity.id
    dto.userId = entity.userId
    dto.nis = entity.nis
    dto.nisn = entity.nisn
    dto.status = entity.status
    dto.gradeId = entity.gradeId
    dto.gradeName = entity.gradeName
    dto.fullName = entity.fullName
    return dto
  }
}

export class ApplicantRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() userId!: string
  @ApiProperty() registrationNumber!: string
  @ApiProperty() fullName!: string
  @ApiProperty() status!: string
  @ApiProperty({ format: 'uuid' }) waveId!: string
  @ApiProperty({ type: String, nullable: true }) waveName!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  targetGradeId!: string | null

  static fromDomain(entity: AdmissionApplicationRef): ApplicantRefResponseDto {
    const dto = new ApplicantRefResponseDto()
    dto.id = entity.id
    dto.userId = entity.userId
    dto.registrationNumber = entity.registrationNumber
    dto.fullName = entity.fullName
    dto.status = entity.status
    dto.waveId = entity.waveId
    dto.waveName = entity.waveName
    dto.targetGradeId = entity.targetGradeId
    return dto
  }
}
