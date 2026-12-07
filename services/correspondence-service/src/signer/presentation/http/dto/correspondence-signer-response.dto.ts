import { ApiProperty } from '@nestjs/swagger'
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'

export class CorrespondenceSignerResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  employeeId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  userId!: string | null
  @ApiProperty({ example: 'H. Ahmad Fauzi, S.Pd.I.' }) name!: string
  @ApiProperty({ example: 'Kepala Madrasah' }) title!: string
  @ApiProperty({ type: String, nullable: true }) nip!: string | null
  @ApiProperty({ type: String, nullable: true })
  signatureStorageKey!: string | null
  @ApiProperty() isDefault!: boolean
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(
    entity: CorrespondenceSignerRecord,
  ): CorrespondenceSignerResponseDto {
    const dto = new CorrespondenceSignerResponseDto()
    dto.id = entity.id
    dto.employeeId = entity.employeeId
    dto.userId = entity.userId
    dto.name = entity.name
    dto.title = entity.title
    dto.nip = entity.nip
    dto.signatureStorageKey = entity.signatureStorageKey
    dto.isDefault = entity.isDefault
    dto.isActive = entity.isActive
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
