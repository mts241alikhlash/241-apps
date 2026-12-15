import { ApiProperty } from '@nestjs/swagger'
import type {
  ClassFinalScores,
  FinalScoreStudent,
  FinalScoreSubject,
} from '../../../../application/use-cases/final-scores/final-scores.use-case.js'

export class FinalScoreItemDto {
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: String }) type!: string
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Null when the class was assessed in this item but this student was not',
  })
  score!: number | null
  @ApiProperty({ type: Number }) maxScore!: number
  @ApiProperty({
    type: Number,
    description:
      'The score on a whole 0-100 scale as sent to RDM; a missing score counts as 0',
  })
  value!: number
  @ApiProperty({ type: Boolean }) adjusted!: boolean
  @ApiProperty({ type: Number, nullable: true }) originalScore!: number | null
}

export class FinalScoreWeightsDto {
  @ApiProperty({ type: Number }) sumatif!: number
  @ApiProperty({ type: Number }) sas!: number
}

export class FinalScoreStudentDto {
  @ApiProperty({ type: String, format: 'uuid' }) enrollmentId!: string
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNis!: string | null
  @ApiProperty({ type: String, nullable: true }) studentNisn!: string | null
  @ApiProperty({ type: String, nullable: true }) studentGender!: string | null
  @ApiProperty({ type: String, nullable: true })
  studentBirthPlace!: string | null
  @ApiProperty({ type: String, nullable: true })
  studentBirthDate!: string | null
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Rounded average of every assessed non-ASAS item, as RDM computes Rerata Sumatif',
  })
  sumatif!: number | null
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Rounded average of the assessed ASAS items, as sent to RDM SAS',
  })
  sas!: number | null
  @ApiProperty({ type: Number, nullable: true }) score!: number | null
  @ApiProperty({ type: String, nullable: true }) predicate!: string | null
  @ApiProperty({ type: Boolean, nullable: true }) isComplete!: boolean | null
  @ApiProperty({ type: String, nullable: true }) competency!: string | null
  @ApiProperty({ type: Number, nullable: true }) manualScore!: number | null
  @ApiProperty({ type: Number, nullable: true }) calculatedScore!: number | null
  @ApiProperty({
    type: () => FinalScoreWeightsDto,
    description:
      'Sumatif and SAS weights; Sumatif is the sum of the non-ASAS type weights, and an unset class-subject weighs 60:40',
  })
  weights!: FinalScoreWeightsDto
  @ApiProperty({ type: () => [FinalScoreItemDto] }) items!: FinalScoreItemDto[]

  static fromDomain(row: FinalScoreStudent): FinalScoreStudentDto {
    return Object.assign(new FinalScoreStudentDto(), row)
  }
}

export class FinalScoreSubmissionDto {
  @ApiProperty({ type: String, format: 'date-time' }) submittedAt!: Date
  @ApiProperty({ type: String, nullable: true })
  submittedByName!: string | null
}

export class FinalScoreSubjectDto {
  @ApiProperty({ type: String, format: 'uuid' }) subjectId!: string
  @ApiProperty({ type: String }) name!: string
  @ApiProperty({ type: String, nullable: true }) code!: string | null
  @ApiProperty({ type: String, nullable: true }) teacherName!: string | null
  @ApiProperty({ type: Number }) passingScore!: number
  @ApiProperty({ type: Boolean }) canEditManual!: boolean
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  teachingAssignmentId!: string | null
  @ApiProperty({
    type: () => FinalScoreSubmissionDto,
    nullable: true,
    description:
      'The latest send to the homeroom teacher; null when the subject was never sent',
  })
  submission!: FinalScoreSubmissionDto | null
  @ApiProperty({
    type: Boolean,
    description:
      'True for an editor whose current scores differ from the latest send',
  })
  hasUnsentChanges!: boolean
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
  @ApiProperty({ type: Boolean }) isLocked!: boolean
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

export class ScoreSubmissionResultDto {
  @ApiProperty({ type: String, format: 'date-time' }) submittedAt!: Date

  static fromDomain(result: { submittedAt: Date }): ScoreSubmissionResultDto {
    return Object.assign(new ScoreSubmissionResultDto(), result)
  }
}
