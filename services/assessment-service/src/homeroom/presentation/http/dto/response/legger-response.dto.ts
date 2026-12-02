import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import type { Legger } from '../../../../application/use-cases/get-legger/get-legger.use-case.js'

export class LeggerSubjectResponseDto {
  @ApiProperty({ type: String }) subjectId!: string
  @ApiProperty({ type: String }) name!: string
  @ApiPropertyOptional({ type: String, nullable: true }) code!: string | null
  @ApiPropertyOptional({ type: String, nullable: true }) group!: string | null
}

export class LeggerStudentResponseDto {
  @ApiProperty({ type: String }) enrollmentId!: string
  @ApiPropertyOptional({ type: String, nullable: true }) studentName!:
    string | null
  @ApiPropertyOptional({ type: String, nullable: true }) studentNis!:
    string | null
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    description: 'Final score per subjectId; a missing key means no score yet',
  })
  scores!: Record<string, number>
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number, nullable: true }) average!: number | null
  @ApiProperty({ type: Number, nullable: true }) rank!: number | null
  @ApiProperty({ type: Object }) absence!: {
    sickDays: number
    excusedDays: number
    absentDays: number
  }
}

export class LeggerResponseDto {
  @ApiProperty({ type: String }) classroomId!: string
  @ApiProperty({ type: String }) semesterId!: string
  @ApiProperty({ type: () => [LeggerSubjectResponseDto] })
  subjects!: LeggerSubjectResponseDto[]
  @ApiProperty({ type: () => [LeggerStudentResponseDto] })
  students!: LeggerStudentResponseDto[]

  static fromDomain(domain: Legger): LeggerResponseDto {
    const dto = new LeggerResponseDto()
    dto.classroomId = domain.classroomId
    dto.semesterId = domain.semesterId
    dto.subjects = domain.subjects.map((s) => ({ ...s }))
    dto.students = domain.students.map((s) => ({ ...s }))
    return dto
  }
}
