import { ApiProperty } from '@nestjs/swagger'
import { IsUUID } from 'class-validator'

export class RdmPushStatusQueryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  semesterId!: string
}
