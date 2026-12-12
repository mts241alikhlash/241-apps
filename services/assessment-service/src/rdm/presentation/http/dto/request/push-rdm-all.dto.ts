import { ApiProperty } from '@nestjs/swagger'
import { IsBoolean, IsUUID } from 'class-validator'

export class PushRdmAllDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  semesterId!: string

  @ApiProperty({
    description:
      'Cancel and resend class-subjects already sent in RDM; otherwise they are skipped',
  })
  @IsBoolean()
  confirmResend!: boolean
}
