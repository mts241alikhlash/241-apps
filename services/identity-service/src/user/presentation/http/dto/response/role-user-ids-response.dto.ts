import { ApiProperty } from '@nestjs/swagger'

export class RoleUserIdsResponseDto {
  @ApiProperty({ type: [String] })
  data!: string[]
}
