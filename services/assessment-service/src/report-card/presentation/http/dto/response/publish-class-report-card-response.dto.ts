import { ApiProperty } from '@nestjs/swagger'

export class PublishClassReportCardResponseDto {
  @ApiProperty() total!: number
  @ApiProperty() published!: number
  @ApiProperty() alreadyPublished!: number
  @ApiProperty() withoutScores!: number
}
