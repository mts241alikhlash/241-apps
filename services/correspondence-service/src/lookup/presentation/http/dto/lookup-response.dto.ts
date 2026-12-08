import { ApiProperty } from '@nestjs/swagger'
import type { SchoolProfileReadModel } from '../../../../platform/school-profile/school-profile.port.js'
import type {
  EmployeeLookupItem,
  EmployeeLookupResult,
  LookupContextResult,
  StudentLookupItem,
  StudentLookupResult,
} from '../../../domain/lookup.types.js'

export class SchoolProfileLookupDto {
  @ApiProperty() name!: string
  @ApiProperty({ type: String, nullable: true }) email!: string | null
  @ApiProperty({ type: String, nullable: true }) phone!: string | null
  @ApiProperty({ type: String, nullable: true }) nsm!: string | null
  @ApiProperty({ type: String, nullable: true }) npsn!: string | null
  @ApiProperty({ type: String, nullable: true }) address!: string | null

  static fromDomain(profile: SchoolProfileReadModel): SchoolProfileLookupDto {
    const dto = new SchoolProfileLookupDto()
    dto.name = profile.name
    dto.email = profile.email
    dto.phone = profile.phone
    dto.nsm = profile.nsm
    dto.npsn = profile.npsn
    dto.address = profile.address
    return dto
  }
}

export class LookupContextResponseDto {
  @ApiProperty({ type: String, nullable: true })
  activeAcademicYearName!: string | null

  @ApiProperty({ type: () => SchoolProfileLookupDto, nullable: true })
  schoolProfile!: SchoolProfileLookupDto | null

  @ApiProperty() degraded!: boolean

  static fromDomain(result: LookupContextResult): LookupContextResponseDto {
    const dto = new LookupContextResponseDto()
    dto.activeAcademicYearName = result.activeAcademicYearName
    dto.schoolProfile = result.schoolProfile
      ? SchoolProfileLookupDto.fromDomain(result.schoolProfile)
      : null
    dto.degraded = result.degraded
    return dto
  }
}

export class LookupMetaDto {
  @ApiProperty() degraded!: boolean
}

export class StudentLookupItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty() name!: string
  @ApiProperty() nis!: string
  @ApiProperty() nisn!: string
  @ApiProperty({ type: String, nullable: true }) gender!: string | null
  @ApiProperty({ type: String, nullable: true }) birthPlace!: string | null
  @ApiProperty({ type: String, nullable: true }) birthDate!: string | null
  @ApiProperty({ type: String, nullable: true }) classroomName!: string | null

  static fromDomain(item: StudentLookupItem): StudentLookupItemDto {
    const dto = new StudentLookupItemDto()
    dto.id = item.id
    dto.userId = item.userId
    dto.name = item.name
    dto.nis = item.nis
    dto.nisn = item.nisn
    dto.gender = item.gender
    dto.birthPlace = item.birthPlace
    dto.birthDate = item.birthDate
    dto.classroomName = item.classroomName
    return dto
  }
}

export class StudentLookupListResponseDto {
  @ApiProperty({ type: () => [StudentLookupItemDto] })
  data!: StudentLookupItemDto[]

  @ApiProperty({ type: () => LookupMetaDto })
  meta!: LookupMetaDto

  static fromDomain(result: StudentLookupResult): StudentLookupListResponseDto {
    const dto = new StudentLookupListResponseDto()
    dto.data = result.items.map((item) => StudentLookupItemDto.fromDomain(item))
    dto.meta = { degraded: result.degraded }
    return dto
  }
}

export class EmployeeLookupItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty() name!: string
  @ApiProperty({ type: String, nullable: true }) nip!: string | null
  @ApiProperty({ type: [String] }) positions!: string[]

  static fromDomain(item: EmployeeLookupItem): EmployeeLookupItemDto {
    const dto = new EmployeeLookupItemDto()
    dto.id = item.id
    dto.userId = item.userId
    dto.name = item.name
    dto.nip = item.nip
    dto.positions = item.positions
    return dto
  }
}

export class EmployeeLookupListResponseDto {
  @ApiProperty({ type: () => [EmployeeLookupItemDto] })
  data!: EmployeeLookupItemDto[]

  @ApiProperty({ type: () => LookupMetaDto })
  meta!: LookupMetaDto

  static fromDomain(
    result: EmployeeLookupResult,
  ): EmployeeLookupListResponseDto {
    const dto = new EmployeeLookupListResponseDto()
    dto.data = result.items.map((item) =>
      EmployeeLookupItemDto.fromDomain(item),
    )
    dto.meta = { degraded: result.degraded }
    return dto
  }
}
