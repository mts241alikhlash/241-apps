import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import type { HomeroomClassroomOption } from '../../../../application/use-cases/list-homeroom-classrooms/list-homeroom-classrooms.use-case.js'

export class HomeroomClassroomResponseDto {
  @ApiProperty({ type: String }) id!: string
  @ApiProperty({ type: String }) code!: string
  @ApiPropertyOptional({ type: String, nullable: true }) name!: string | null
  @ApiProperty({ type: String, nullable: true }) gradeId!: string | null
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty({ type: Number, nullable: true }) gradeLevel!: number | null

  static fromDomain(
    row: HomeroomClassroomOption,
  ): HomeroomClassroomResponseDto {
    const dto = new HomeroomClassroomResponseDto()
    dto.id = row.id
    dto.code = row.code
    dto.name = row.name
    dto.gradeId = row.gradeId
    dto.gradeName = row.gradeName
    dto.gradeLevel = row.gradeLevel
    return dto
  }
}

export class HomeroomClassroomListResponseDto {
  @ApiProperty({ type: () => [HomeroomClassroomResponseDto] })
  data!: HomeroomClassroomResponseDto[]

  static fromDomain(
    rows: HomeroomClassroomOption[],
  ): HomeroomClassroomListResponseDto {
    const dto = new HomeroomClassroomListResponseDto()
    dto.data = rows.map((row) => HomeroomClassroomResponseDto.fromDomain(row))
    return dto
  }
}
