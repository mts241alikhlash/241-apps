import { ApiProperty } from '@nestjs/swagger'

export class SchoolUnitProfileResponseDto {
  @ApiProperty({ example: 'SMA Negeri 1' })
  name!: string

  @ApiProperty({ example: 'contact@school.sch.id', nullable: true })
  email!: string | null

  @ApiProperty({ example: '021-1234567', nullable: true })
  phone!: string | null

  @ApiProperty({ type: String, nullable: true })
  nsm!: string | null

  @ApiProperty({ type: String, nullable: true })
  npsn!: string | null

  @ApiProperty({ type: String, nullable: true })
  address!: string | null
}
