import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsBoolean, IsOptional } from 'class-validator'

export class PushRdmDto {
  @ApiPropertyOptional({
    description:
      'Cancel the scores already sent in RDM and send again; resets capaian edited in RDM',
  })
  @IsOptional()
  @IsBoolean()
  confirmResend?: boolean
}
