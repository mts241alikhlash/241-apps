import { ApiProperty } from '@nestjs/swagger'
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator'

export class ExamItemImportDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  teachingAssignmentId!: string

  @ApiProperty({ maxLength: 200 })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  examTitle!: string
}

export class ExamItemImportTitlesQueryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  teachingAssignmentId!: string
}

export class ExamImportRowDto {
  @ApiProperty({ format: 'uuid' }) enrollmentId!: string
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty() score!: number
}

export class ExamItemImportTitlesResponseDto {
  @ApiProperty({ type: [String] }) titles!: string[]
}

export class ExamItemImportPreviewResponseDto {
  @ApiProperty() examTitle!: string
  @ApiProperty() itemName!: string
  @ApiProperty() itemExists!: boolean
  @ApiProperty({ type: [ExamImportRowDto] }) matched!: ExamImportRowDto[]
  @ApiProperty({ type: [ExamImportRowDto] }) unmatched!: ExamImportRowDto[]
}

export class ExamItemImportResultResponseDto {
  @ApiProperty({ format: 'uuid' }) assessmentItemId!: string
  @ApiProperty() examTitle!: string
  @ApiProperty() applied!: number
  @ApiProperty() unmatched!: number
}
