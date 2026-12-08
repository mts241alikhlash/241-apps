import { ApiProperty } from '@nestjs/swagger'
import type { StudentDirectoryRow } from '../../../../domain/repositories/student-identity-read.port.js'

export class StudentDirectoryItemDto {
  @ApiProperty({ type: String })
  id!: string

  @ApiProperty({ type: String })
  userId!: string

  @ApiProperty({ type: String })
  nis!: string

  @ApiProperty({ type: String })
  nisn!: string

  @ApiProperty({ type: String, nullable: true })
  activeClassroomId!: string | null

  static fromDomain(row: StudentDirectoryRow): StudentDirectoryItemDto {
    const dto = new StudentDirectoryItemDto()
    dto.id = row.id
    dto.userId = row.userId
    dto.nis = row.nis
    dto.nisn = row.nisn
    dto.activeClassroomId = row.activeClassroomId
    return dto
  }
}

export class StudentDirectoryListResponseDto {
  @ApiProperty({ type: [StudentDirectoryItemDto] })
  data!: StudentDirectoryItemDto[]

  static fromDomain(
    rows: StudentDirectoryRow[],
  ): StudentDirectoryListResponseDto {
    const dto = new StudentDirectoryListResponseDto()
    dto.data = rows.map((row) => StudentDirectoryItemDto.fromDomain(row))
    return dto
  }
}
