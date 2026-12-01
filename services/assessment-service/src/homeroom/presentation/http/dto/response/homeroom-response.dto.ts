import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import type { HomeroomData } from '../../../../application/use-cases/get-homeroom-data/get-homeroom-data.use-case.js'
import type { SaveHomeroomDataResult } from '../../../../application/use-cases/save-homeroom-data/save-homeroom-data.use-case.js'

export class HomeroomExtracurricularResponseDto {
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: Number, nullable: true }) score!: number | null
  @ApiProperty({ type: String, nullable: true }) grade!: string | null
  @ApiPropertyOptional({ type: String, nullable: true }) description?:
    string | null
}

export class HomeroomAchievementResponseDto {
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: String }) note!: string
}

export class HomeroomStudentResponseDto {
  @ApiProperty({ type: () => [HomeroomAchievementResponseDto] })
  achievements!: HomeroomAchievementResponseDto[]

  @ApiProperty({ type: String }) enrollmentId!: string
  @ApiPropertyOptional({ type: String, nullable: true }) studentName!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) studentNis!:
    string | null
  @ApiProperty({ type: () => [HomeroomExtracurricularResponseDto] })
  extracurriculars!: HomeroomExtracurricularResponseDto[]
  @ApiProperty({ type: String, nullable: true }) worshipConduct!: string | null
  @ApiProperty({ type: String, nullable: true }) moralConduct!: string | null
  @ApiProperty({ type: String, nullable: true }) diligence!: string | null
  @ApiProperty({ type: String, nullable: true }) discipline!: string | null
  @ApiProperty({ type: String, nullable: true }) neatness!: string | null
  @ApiProperty({ type: String, nullable: true }) cleanliness!: string | null
  @ApiProperty({ type: Number }) sickDays!: number
  @ApiProperty({ type: Number }) excusedDays!: number
  @ApiProperty({ type: Number }) absentDays!: number
  @ApiProperty({ type: String, nullable: true }) homeroomNote!: string | null
  @ApiPropertyOptional({ type: String, nullable: true }) cocurricularNote?:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) parentNote?:
    string | null
  @ApiProperty({ type: String, nullable: true }) promotionStatus!: string | null
  @ApiProperty({ type: String, nullable: true }) promotionTarget!: string | null

  static fromDomain(
    domain: HomeroomData['students'][number],
  ): HomeroomStudentResponseDto {
    const dto = new HomeroomStudentResponseDto()
    dto.enrollmentId = domain.enrollmentId
    dto.studentName = domain.studentName
    dto.studentNis = domain.studentNis
    dto.achievements = domain.achievements.map((item) => ({ ...item }))
    dto.extracurriculars = domain.extracurriculars.map((item) => ({ ...item }))
    dto.worshipConduct = domain.worshipConduct
    dto.moralConduct = domain.moralConduct
    dto.diligence = domain.diligence
    dto.discipline = domain.discipline
    dto.neatness = domain.neatness
    dto.cleanliness = domain.cleanliness
    dto.sickDays = domain.sickDays
    dto.excusedDays = domain.excusedDays
    dto.absentDays = domain.absentDays
    dto.homeroomNote = domain.homeroomNote
    dto.cocurricularNote = domain.cocurricularNote ?? null
    dto.parentNote = domain.parentNote ?? null
    dto.promotionStatus = domain.promotionStatus
    dto.promotionTarget = domain.promotionTarget
    return dto
  }
}

export class HomeroomDataResponseDto {
  @ApiProperty({ type: String }) classroomId!: string
  @ApiProperty({ type: String }) semesterId!: string
  @ApiProperty({ type: Boolean }) isEvenSemester!: boolean
  @ApiProperty({ type: () => [HomeroomStudentResponseDto] })
  students!: HomeroomStudentResponseDto[]

  static fromDomain(domain: HomeroomData): HomeroomDataResponseDto {
    const dto = new HomeroomDataResponseDto()
    dto.classroomId = domain.classroomId
    dto.semesterId = domain.semesterId
    dto.isEvenSemester = domain.isEvenSemester
    dto.students = domain.students.map((s) =>
      HomeroomStudentResponseDto.fromDomain(s),
    )
    return dto
  }
}

export class SaveHomeroomDataResponseDto {
  @ApiProperty({ type: Number }) saved!: number

  static fromDomain(
    domain: SaveHomeroomDataResult,
  ): SaveHomeroomDataResponseDto {
    const dto = new SaveHomeroomDataResponseDto()
    dto.saved = domain.saved
    return dto
  }
}
