import { ApiProperty } from '@nestjs/swagger'
import type { StudentWithDetails } from '../../../../domain/entities/student.entity.js'

export class StudentInternalSearchItemDto {
  @ApiProperty() id!: string
  @ApiProperty() userId!: string
  @ApiProperty() nis!: string
  @ApiProperty() nisn!: string

  @ApiProperty({ enum: ['ACTIVE', 'TRANSFERRED', 'DROPPED', 'GRADUATED'] })
  status!: 'ACTIVE' | 'TRANSFERRED' | 'DROPPED' | 'GRADUATED'

  @ApiProperty({ type: String, nullable: true })
  gradeId!: string | null

  @ApiProperty({ type: String, nullable: true })
  gradeName!: string | null

  @ApiProperty({ type: String, nullable: true })
  fullName!: string | null

  static fromDomain(student: StudentWithDetails): StudentInternalSearchItemDto {
    const dto = new StudentInternalSearchItemDto()
    dto.id = student.id
    dto.userId = student.userId
    dto.nis = student.nis
    dto.nisn = student.nisn
    dto.status = student.status
    dto.gradeId = student.gradeId ?? null
    dto.gradeName = student.grade?.name ?? null
    dto.fullName = student.user?.profile?.name ?? null
    return dto
  }
}

export class StudentInternalSearchResponseDto {
  @ApiProperty({ type: [StudentInternalSearchItemDto] })
  data!: StudentInternalSearchItemDto[]

  static fromDomain(
    students: StudentWithDetails[],
  ): StudentInternalSearchResponseDto {
    const dto = new StudentInternalSearchResponseDto()
    dto.data = students.map((student) =>
      StudentInternalSearchItemDto.fromDomain(student),
    )
    return dto
  }
}
