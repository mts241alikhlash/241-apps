import { ApiProperty } from '@nestjs/swagger'
import type { EmployeeDirectoryRow } from '../../../../domain/repositories/employee-identity-read.port.js'

export class EmployeeDirectoryItemDto {
  @ApiProperty({ type: String })
  id!: string

  @ApiProperty({ type: String })
  userId!: string

  @ApiProperty({ type: String, nullable: true })
  nip!: string | null

  @ApiProperty({ type: [String] })
  positions!: string[]

  static fromDomain(row: EmployeeDirectoryRow): EmployeeDirectoryItemDto {
    const dto = new EmployeeDirectoryItemDto()
    dto.id = row.id
    dto.userId = row.userId
    dto.nip = row.nip
    dto.positions = row.positions
    return dto
  }
}

export class EmployeeDirectoryListResponseDto {
  @ApiProperty({ type: [EmployeeDirectoryItemDto] })
  data!: EmployeeDirectoryItemDto[]

  static fromDomain(
    rows: EmployeeDirectoryRow[],
  ): EmployeeDirectoryListResponseDto {
    const dto = new EmployeeDirectoryListResponseDto()
    dto.data = rows.map((row) => EmployeeDirectoryItemDto.fromDomain(row))
    return dto
  }
}
