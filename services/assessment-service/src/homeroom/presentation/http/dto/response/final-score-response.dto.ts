import { ApiProperty } from '@nestjs/swagger'
import type {
  ClassFinalScores,
  FinalScoreStudent,
  FinalScoreSubject,
} from '../../../../application/use-cases/final-scores/final-scores.use-case.js'

export class FinalScoreStudentDto {
  @ApiProperty({ type: String, format: 'uuid' }) enrollmentId!: string
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: Number, nullable: true }) daily!: number | null
  @ApiProperty({ type: Number, nullable: true }) assignment!: number | null
  @ApiProperty({ type: Number, nullable: true }) midterm!: number | null
  @ApiProperty({ type: Number, nullable: true }) final!: number | null
  @ApiProperty({ type: Number, nullable: true }) score!: number | null
  @ApiProperty({ type: String, nullable: true }) predicate!: string | null
  @ApiProperty({ type: Boolean, nullable: true }) isComplete!: boolean | null

  static fromDomain(row: FinalScoreStudent): FinalScoreStudentDto {
    return Object.assign(new FinalScoreStudentDto(), row)
  }
}

export class FinalScoreSubjectDto {
  @ApiProperty({ type: String, format: 'uuid' }) subjectId!: string
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: String, nullable: true }) code!: string | null
  @ApiProperty({ type: Number }) passingScore!: number
  @ApiProperty({ type: () => [FinalScoreStudentDto] })
  students!: FinalScoreStudentDto[]

  static fromDomain(row: FinalScoreSubject): FinalScoreSubjectDto {
    return Object.assign(new FinalScoreSubjectDto(), {
      ...row,
      students: row.students.map((s) => FinalScoreStudentDto.fromDomain(s)),
    })
  }
}

export class ClassFinalScoresDto {
  @ApiProperty({ type: String, format: 'uuid' }) classroomId!: string
  @ApiProperty({ type: String, format: 'uuid' }) semesterId!: string
  @ApiProperty({ type: () => [FinalScoreSubjectDto] })
  subjects!: FinalScoreSubjectDto[]
}

export class ClassFinalScoresResponseDto {
  @ApiProperty({ type: () => ClassFinalScoresDto }) data!: ClassFinalScoresDto

  static fromDomain(domain: ClassFinalScores): ClassFinalScoresResponseDto {
    const dto = new ClassFinalScoresResponseDto()
    dto.data = Object.assign(new ClassFinalScoresDto(), {
      ...domain,
      subjects: domain.subjects.map((s) => FinalScoreSubjectDto.fromDomain(s)),
    })
    return dto
  }
}
