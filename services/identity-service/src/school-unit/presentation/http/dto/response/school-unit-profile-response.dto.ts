import { ApiProperty } from '@nestjs/swagger'
import type { AddressEntity } from '../../../../../shared/domain/entities/address.entity.js'
import type { SchoolUnitWithDetails } from '../../../../domain/entities/school-unit.entity.js'

export class SchoolUnitAddressPartsDto {
  @ApiProperty({ type: String })
  street!: string

  @ApiProperty({ type: String })
  rt!: string

  @ApiProperty({ type: String })
  rw!: string

  @ApiProperty({ type: String })
  village!: string

  @ApiProperty({ type: String })
  district!: string

  @ApiProperty({ type: String })
  city!: string

  @ApiProperty({ type: String })
  province!: string

  @ApiProperty({ type: String })
  postalCode!: string

  static fromDomain(domain: AddressEntity): SchoolUnitAddressPartsDto {
    const dto = new SchoolUnitAddressPartsDto()
    dto.street = domain.street
    dto.rt = domain.rt
    dto.rw = domain.rw
    dto.village = domain.village
    dto.district = domain.district
    dto.city = domain.city
    dto.province = domain.province
    dto.postalCode = domain.postalCode
    return dto
  }
}

export class SchoolUnitSocialMediaItemDto {
  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: String })
  baseUrl!: string

  @ApiProperty({ type: String })
  username!: string
}

export class SchoolUnitProfileResponseDto {
  @ApiProperty({ example: 'SMA Negeri 1' })
  name!: string

  @ApiProperty({ example: 'contact@school.sch.id', nullable: true })
  email!: string | null

  @ApiProperty({ example: '021-1234567', nullable: true })
  phone!: string | null

  @ApiProperty({ type: String, nullable: true })
  nsm!: string | null

  @ApiProperty({ type: String, nullable: true })
  npsn!: string | null

  @ApiProperty({ type: String, nullable: true })
  address!: string | null

  @ApiProperty({ type: String, nullable: true })
  surname!: string | null

  @ApiProperty({ enum: ['PRIVATE', 'PUBLIC'], nullable: true })
  status!: 'PRIVATE' | 'PUBLIC' | null

  @ApiProperty({ type: String, nullable: true })
  typeName!: string | null

  @ApiProperty({ type: String, nullable: true })
  website!: string | null

  @ApiProperty({ type: Number, nullable: true })
  latitude!: number | null

  @ApiProperty({ type: Number, nullable: true })
  longitude!: number | null

  @ApiProperty({ type: () => SchoolUnitAddressPartsDto, nullable: true })
  addressParts!: SchoolUnitAddressPartsDto | null

  @ApiProperty({ type: () => SchoolUnitSocialMediaItemDto, isArray: true })
  socialMedias!: SchoolUnitSocialMediaItemDto[]

  static fromDomain(
    domain: SchoolUnitWithDetails,
    address: AddressEntity | null,
  ): SchoolUnitProfileResponseDto {
    const dto = new SchoolUnitProfileResponseDto()
    dto.name = domain.name
    dto.email = domain.email ?? null
    dto.phone = domain.phone ?? null
    dto.nsm = domain.nsm ?? null
    dto.npsn = domain.npsn ?? null
    dto.address = address
      ? `${address.street} RT ${address.rt} RW ${address.rw}, ${address.village}, ${address.district}, ${address.city}, ${address.province} ${address.postalCode}`
      : null
    dto.surname = domain.surname ?? null
    dto.status = domain.status ?? null
    dto.typeName = domain.type?.name ?? null
    dto.website = domain.website ?? null
    dto.latitude = address?.latitude ?? null
    dto.longitude = address?.longitude ?? null
    dto.addressParts = address
      ? SchoolUnitAddressPartsDto.fromDomain(address)
      : null
    dto.socialMedias = (domain.socialMedias ?? []).flatMap((item) => {
      if (item.deletedAt != null || item.socialMedia?.deletedAt != null) {
        return []
      }
      if (!item.socialMedia) {
        return []
      }
      if (typeof item.username !== 'string' || item.username.trim() === '') {
        return []
      }
      const entry = new SchoolUnitSocialMediaItemDto()
      entry.name = item.socialMedia.name
      entry.baseUrl = item.socialMedia.baseUrl ?? ''
      entry.username = item.username
      return [entry]
    })
    return dto
  }
}
