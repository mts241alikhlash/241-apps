import { ApiProperty } from '@nestjs/swagger'
import type { CorrespondenceSettingRecord } from '../../../domain/entities/correspondence-setting.entity.js'

export class CorrespondenceSettingResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'default' }) key!: string
  @ApiProperty({ example: 'PPI-MTs' }) institutionCode!: string
  @ApiProperty({ example: 'Bandung' }) defaultCity!: string
  @ApiProperty() arabicInstitutionName!: string
  @ApiProperty() institutionTitle!: string
  @ApiProperty() addressLines!: string
  @ApiProperty({ type: String, nullable: true }) phone!: string | null
  @ApiProperty({ type: String, nullable: true }) email!: string | null
  @ApiProperty({ type: String, nullable: true })
  accreditationBar!: string | null
  @ApiProperty({ type: String, nullable: true })
  logoStorageKey!: string | null
  @ApiProperty({ type: String, nullable: true })
  stampStorageKey!: string | null
  @ApiProperty({ type: String, nullable: true })
  basmalahStorageKey!: string | null
  @ApiProperty() closingMottoArabic!: string
  @ApiProperty({ example: '{seq}/{inst}/{code}/{romanMonth}/{year}' })
  defaultNumberPattern!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  updatedById!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(
    entity: CorrespondenceSettingRecord,
  ): CorrespondenceSettingResponseDto {
    const dto = new CorrespondenceSettingResponseDto()
    dto.id = entity.id
    dto.key = entity.key
    dto.institutionCode = entity.institutionCode
    dto.defaultCity = entity.defaultCity
    dto.arabicInstitutionName = entity.arabicInstitutionName
    dto.institutionTitle = entity.institutionTitle
    dto.addressLines = entity.addressLines
    dto.phone = entity.phone
    dto.email = entity.email
    dto.accreditationBar = entity.accreditationBar
    dto.logoStorageKey = entity.logoStorageKey
    dto.stampStorageKey = entity.stampStorageKey
    dto.basmalahStorageKey = entity.basmalahStorageKey
    dto.closingMottoArabic = entity.closingMottoArabic
    dto.defaultNumberPattern = entity.defaultNumberPattern
    dto.updatedById = entity.updatedById
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
