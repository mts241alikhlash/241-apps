import { ApiProperty } from '@nestjs/swagger'

export class UnpublishClassReportCardResponseDto {
  @ApiProperty() total!: number
  @ApiProperty() unpublished!: number
}
