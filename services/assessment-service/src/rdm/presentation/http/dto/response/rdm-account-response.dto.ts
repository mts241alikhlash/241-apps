import { ApiProperty } from '@nestjs/swagger'
import type { RdmAccountView } from '../../../../application/use-cases/get-rdm-account.use-case.js'

export class RdmAccountResponseDto {
  @ApiProperty({ description: 'Whether the RDM integration is configured' })
  configured!: boolean

  @ApiProperty({ type: String, nullable: true })
  username!: string | null

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  verifiedAt!: string | null

  static fromDomain(view: RdmAccountView): RdmAccountResponseDto {
    const dto = new RdmAccountResponseDto()
    dto.configured = view.configured
    dto.username = view.username
    dto.verifiedAt = view.verifiedAt ? view.verifiedAt.toISOString() : null
    return dto
  }
}
