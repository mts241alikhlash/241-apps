import { ApiProperty } from '@nestjs/swagger'

export class RdmPushBatchResponseDto {
  @ApiProperty({ format: 'uuid' })
  batchId!: string
}
