import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import type { HomeroomData } from '../../../../application/use-cases/get-homeroom-data/get-homeroom-data.use-case.js'
import type { SaveHomeroomDataResult } from '../../../../application/use-cases/save-homeroom-data/save-homeroom-data.use-case.js'

export class HomeroomExtracurricularResponseDto {
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: Number, nullable: true }) score!: number | null
  @ApiProperty({ type: String, nullable: true }) predicate!: string | null
}

export class HomeroomStudentResponseDto {
  @ApiProperty({ type: String }) enrollmentId!: string
  @ApiPropertyOptional({ type: String, nullable: true }) studentName!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) studentNis!:
    string | null
  @ApiProperty({ type: () => [HomeroomExtracurricularResponseDto] })
  extracurriculars!: HomeroomExtracurricularResponseDto[]
  @ApiProperty({ type: String, nullable: true }) kelakuanIbadah!: string | null
  @ApiProperty({ type: String, nullable: true }) kelakuanAkhlaq!: string | null
  @ApiProperty({ type: String, nullable: true }) kerajinan!: string | null
  @ApiProperty({ type: String, nullable: true }) kedisiplinan!: string | null
  @ApiProperty({ type: String, nullable: true }) kerapihan!: string | null
  @ApiProperty({ type: String, nullable: true }) kebersihan!: string | null
  @ApiProperty({ type: Number }) sakit!: number
  @ApiProperty({ type: Number }) ijin!: number
  @ApiProperty({ type: Number }) alpa!: number
  @ApiProperty({ type: String, nullable: true }) catatanWaliKelas!:
    string | null
  @ApiProperty({ type: String, nullable: true }) kenaikanStatus!: string | null
  @ApiProperty({ type: String, nullable: true }) kenaikanTarget!: string | null

  static fromDomain(
    domain: HomeroomData['students'][number],
  ): HomeroomStudentResponseDto {
    const dto = new HomeroomStudentResponseDto()
    dto.enrollmentId = domain.enrollmentId
    dto.studentName = domain.studentName
    dto.studentNis = domain.studentNis
    dto.extracurriculars = domain.extracurriculars.map((item) => ({ ...item }))
    dto.kelakuanIbadah = domain.kelakuanIbadah
    dto.kelakuanAkhlaq = domain.kelakuanAkhlaq
    dto.kerajinan = domain.kerajinan
    dto.kedisiplinan = domain.kedisiplinan
    dto.kerapihan = domain.kerapihan
    dto.kebersihan = domain.kebersihan
    dto.sakit = domain.sakit
    dto.ijin = domain.ijin
    dto.alpa = domain.alpa
    dto.catatanWaliKelas = domain.catatanWaliKelas
    dto.kenaikanStatus = domain.kenaikanStatus
    dto.kenaikanTarget = domain.kenaikanTarget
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
