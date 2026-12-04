import { ApiProperty } from '@nestjs/swagger'
import type {
  AcademicYearRef,
  SemesterRef,
} from '../../../platform/academic-lookup/academic-lookup.port.js'

export class AcademicYearRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: '2026/2027' }) name!: string

  static fromDomain(entity: AcademicYearRef): AcademicYearRefResponseDto {
    const dto = new AcademicYearRefResponseDto()
    dto.id = entity.id
    dto.name = entity.name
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
