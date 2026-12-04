import { ApiProperty } from '@nestjs/swagger'
import type { GetAcademicPublicSummaryUseCase } from '../../../../application/use-cases/get-academic-public-summary/get-academic-public-summary.use-case.js'

type AcademicPublicSummaryOutput = Awaited<
  ReturnType<GetAcademicPublicSummaryUseCase['execute']>
>
type AcademicPublicGradeOutput = AcademicPublicSummaryOutput['grades'][number]
type AcademicPublicSubjectGroupOutput =
  AcademicPublicGradeOutput['subjectGroups'][number]
type AcademicPublicSubjectOutput =
  AcademicPublicSubjectGroupOutput['subjects'][number]
type AcademicPublicExtracurricularOutput =
  AcademicPublicSummaryOutput['extracurriculars'][number]

export class AcademicPublicYearDto {
  @ApiProperty({ type: String })
  name!: string

  static fromDomain(
    domain: NonNullable<AcademicPublicSummaryOutput['academicYear']>,
  ): AcademicPublicYearDto {
    const dto = new AcademicPublicYearDto()
    dto.name = domain.name
    return dto
  }
}

export class AcademicPublicSubjectDto {
  @ApiProperty({ type: String, nullable: true })
  code!: string | null

  @ApiProperty({ type: String })
  name!: string

  static fromDomain(
    domain: AcademicPublicSubjectOutput,
  ): AcademicPublicSubjectDto {
    const dto = new AcademicPublicSubjectDto()
    dto.code = domain.code
    dto.name = domain.name
    return dto
  }
}

export class AcademicPublicSubjectGroupDto {
  @ApiProperty({ type: String })
  label!: string

  @ApiProperty({ type: () => AcademicPublicSubjectDto, isArray: true })
  subjects!: AcademicPublicSubjectDto[]

  static fromDomain(
    domain: AcademicPublicSubjectGroupOutput,
  ): AcademicPublicSubjectGroupDto {
    const dto = new AcademicPublicSubjectGroupDto()
    dto.label = domain.label
    dto.subjects = domain.subjects.map((subject) =>
      AcademicPublicSubjectDto.fromDomain(subject),
    )
    return dto
  }
}

export class AcademicPublicGradeDto {
  @ApiProperty({ type: String })
  id!: string

  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: Number })
  level!: number

  @ApiProperty({ type: String, nullable: true })
  curriculumName!: string | null

  @ApiProperty({ type: () => AcademicPublicSubjectGroupDto, isArray: true })
  subjectGroups!: AcademicPublicSubjectGroupDto[]

  static fromDomain(domain: AcademicPublicGradeOutput): AcademicPublicGradeDto {
    const dto = new AcademicPublicGradeDto()
    dto.id = domain.id
    dto.name = domain.name
    dto.level = domain.level
    dto.curriculumName = domain.curriculumName
    dto.subjectGroups = domain.subjectGroups.map((group) =>
      AcademicPublicSubjectGroupDto.fromDomain(group),
    )
    return dto
  }
}

export class AcademicPublicExtracurricularDto {
  @ApiProperty({ type: String })
  id!: string

  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: String, nullable: true })
  description!: string | null

  static fromDomain(
    domain: AcademicPublicExtracurricularOutput,
  ): AcademicPublicExtracurricularDto {
    const dto = new AcademicPublicExtracurricularDto()
    dto.id = domain.id
    dto.name = domain.name
    dto.description = domain.description
    return dto
  }
}

export class AcademicPublicSummaryDataDto {
  @ApiProperty({ type: () => AcademicPublicYearDto, nullable: true })
  academicYear!: AcademicPublicYearDto | null

  @ApiProperty({ type: [String] })
  curricula!: string[]

  @ApiProperty({ type: String, nullable: true })
  primaryCurriculumName!: string | null

  @ApiProperty({ type: Number })
  classroomCount!: number

  @ApiProperty({ type: [String] })
  classrooms!: string[]

  @ApiProperty({ type: Number })
  subjectCount!: number

  @ApiProperty({ type: () => AcademicPublicGradeDto, isArray: true })
  grades!: AcademicPublicGradeDto[]

  @ApiProperty({ type: () => AcademicPublicExtracurricularDto, isArray: true })
  extracurriculars!: AcademicPublicExtracurricularDto[]

  static fromDomain(
    domain: AcademicPublicSummaryOutput,
  ): AcademicPublicSummaryDataDto {
    const dto = new AcademicPublicSummaryDataDto()
    dto.academicYear = domain.academicYear
      ? AcademicPublicYearDto.fromDomain(domain.academicYear)
      : null
    dto.curricula = domain.curricula
    dto.primaryCurriculumName = domain.primaryCurriculumName
    dto.classroomCount = domain.classroomCount
    dto.classrooms = domain.classrooms
    dto.subjectCount = domain.subjectCount
    dto.grades = domain.grades.map((grade) =>
      AcademicPublicGradeDto.fromDomain(grade),
    )
    dto.extracurriculars = domain.extracurriculars.map((item) =>
      AcademicPublicExtracurricularDto.fromDomain(item),
    )
    return dto
  }
}

export class AcademicPublicSummaryResponseDto {
  @ApiProperty({ type: () => AcademicPublicSummaryDataDto })
  data!: AcademicPublicSummaryDataDto

  static fromDomain(
    domain: AcademicPublicSummaryOutput,
  ): AcademicPublicSummaryResponseDto {
    const dto = new AcademicPublicSummaryResponseDto()
    dto.data = AcademicPublicSummaryDataDto.fromDomain(domain)
    return dto
  }
}
