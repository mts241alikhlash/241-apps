import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import type { HomeroomData } from '../../../../application/use-cases/get-homeroom-data/get-homeroom-data.use-case.js'
import type {
  HomeroomLockResult,
  HomeroomUnlockResult,
} from '../../../../application/use-cases/homeroom-lock/homeroom-lock.use-case.js'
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
  @ApiProperty({ type: String, nullable: true }) level!: string | null
  @ApiProperty({ type: String, nullable: true }) rank!: string | null
  @ApiProperty({ type: String, nullable: true }) field!: string | null
}

export class HomeroomCocurricularResponseDto {
  @ApiProperty({ type: String }) dimension!: string
  @ApiProperty({ type: String }) level!: string
  @ApiProperty({ type: String }) predicate!: string
  @ApiProperty({ type: String }) description!: string
}

export class HomeroomStudentResponseDto {
  @ApiProperty({ type: () => [HomeroomCocurricularResponseDto] })
  cocurriculars!: HomeroomCocurricularResponseDto[]

  @ApiProperty({ type: () => [HomeroomAchievementResponseDto] })
  achievements!: HomeroomAchievementResponseDto[]

  @ApiProperty({ type: String }) enrollmentId!: string
  @ApiPropertyOptional({ type: String, nullable: true }) studentName!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) studentNis!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) studentNisn!:
    string | null
  @ApiPropertyOptional({ enum: ['MALE', 'FEMALE'], nullable: true })
  gender!: 'MALE' | 'FEMALE' | null
  @ApiPropertyOptional({ type: String, nullable: true }) birthPlace!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) birthDate!:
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
  @ApiProperty({ type: String, nullable: true }) promotionStatus!: string | null
  @ApiProperty({ type: String, nullable: true }) promotionTarget!: string | null

  static fromDomain(
    domain: HomeroomData['students'][number],
  ): HomeroomStudentResponseDto {
    const dto = new HomeroomStudentResponseDto()
    dto.enrollmentId = domain.enrollmentId
    dto.studentName = domain.studentName
    dto.studentNis = domain.studentNis
    dto.studentNisn = domain.studentNisn
    dto.gender = domain.gender
    dto.birthPlace = domain.birthPlace
    dto.birthDate = domain.birthDate
    dto.achievements = domain.achievements.map((item) => ({ ...item }))
    dto.cocurriculars = domain.cocurriculars.map((item) => ({ ...item }))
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
    dto.promotionStatus = domain.promotionStatus
    dto.promotionTarget = domain.promotionTarget
    return dto
  }
}

export class HomeroomDataResponseDto {
  @ApiProperty({ type: String }) classroomId!: string
  @ApiProperty({ type: String }) semesterId!: string
  @ApiProperty({ type: Boolean }) isEvenSemester!: boolean
  @ApiProperty({ type: Boolean }) isLocked!: boolean
  @ApiProperty({ type: Number }) cocurricularActivityCount!: number
  @ApiProperty({ type: () => [HomeroomStudentResponseDto] })
  students!: HomeroomStudentResponseDto[]

  static fromDomain(domain: HomeroomData): HomeroomDataResponseDto {
    const dto = new HomeroomDataResponseDto()
    dto.classroomId = domain.classroomId
    dto.semesterId = domain.semesterId
    dto.isEvenSemester = domain.isEvenSemester
    dto.isLocked = domain.isLocked
    dto.cocurricularActivityCount = domain.cocurricularActivityCount
    dto.students = domain.students.map((s) =>
      HomeroomStudentResponseDto.fromDomain(s),
    )
    return dto
  }
}

export class HomeroomLockResponseDto {
  @ApiProperty({ type: String, format: 'uuid' }) classroomId!: string
  @ApiProperty({ type: String, format: 'uuid' }) semesterId!: string
  @ApiProperty({ type: Boolean }) isLocked!: boolean
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) published!: number
  @ApiProperty({ type: Number }) alreadyPublished!: number
  @ApiProperty({ type: Number }) withoutScores!: number

  static fromDomain(domain: HomeroomLockResult): HomeroomLockResponseDto {
    return Object.assign(new HomeroomLockResponseDto(), domain)
  }
}

export class HomeroomUnlockResponseDto {
  @ApiProperty({ type: String, format: 'uuid' }) classroomId!: string
  @ApiProperty({ type: String, format: 'uuid' }) semesterId!: string
  @ApiProperty({ type: Boolean }) isLocked!: boolean
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) unpublished!: number

  static fromDomain(domain: HomeroomUnlockResult): HomeroomUnlockResponseDto {
    return Object.assign(new HomeroomUnlockResponseDto(), domain)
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
