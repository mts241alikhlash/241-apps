import { ApiProperty } from '@nestjs/swagger'
import type {
  SchoolAcademicSnapshot,
  SchoolHrSnapshot,
  SchoolIdentitySnapshot,
  SchoolSnapshot,
  SchoolStudentSnapshot,
} from '../../../../platform/school-snapshot/school-snapshot.port.js'
import type {
  AdminSchoolProfileResult,
  PublicSchoolProfileResult,
} from '../../application/services/school-profile-view.mapper.js'
import type { SchoolProfileEditorial } from '../../domain/policies/school-profile-editorial.schema.js'

export class SchoolProfileHeroSlideDto {
  @ApiProperty({ type: String, nullable: true })
  fileId!: string | null

  @ApiProperty({ type: String, nullable: true })
  builtInSrc!: string | null

  @ApiProperty({ type: String })
  title!: string

  @ApiProperty({ type: String })
  caption!: string

  @ApiProperty({ type: String })
  alt!: string
}

export class SchoolProfileHeroDto {
  @ApiProperty({ type: String })
  headline!: string

  @ApiProperty({ type: String })
  description!: string

  @ApiProperty({ type: String })
  primaryCtaLabel!: string

  @ApiProperty({ type: String })
  primaryCtaUrl!: string

  @ApiProperty({ type: () => SchoolProfileHeroSlideDto, isArray: true })
  slides!: SchoolProfileHeroSlideDto[]
}

export class SchoolProfileAccreditationDto {
  @ApiProperty({ type: String })
  grade!: string

  @ApiProperty({ type: String, nullable: true })
  certificateNumber!: string | null

  @ApiProperty({ type: Number, nullable: true })
  year!: number | null
}

export class SchoolProfileAboutDto {
  @ApiProperty({ type: String, nullable: true })
  principalGreetingTitle!: string | null

  @ApiProperty({ type: String, nullable: true })
  principalGreetingBody!: string | null

  @ApiProperty({ type: String, nullable: true })
  principalPhotoFileId!: string | null

  @ApiProperty({ type: String, nullable: true })
  history!: string | null

  @ApiProperty({ type: String, nullable: true })
  vision!: string | null

  @ApiProperty({ type: [String] })
  missions!: string[]

  @ApiProperty({ type: () => SchoolProfileAccreditationDto, nullable: true })
  accreditation!: SchoolProfileAccreditationDto | null

  @ApiProperty({ type: String, nullable: true })
  serviceHours!: string | null
}

export class SchoolProfileHighlightDto {
  @ApiProperty({ type: String })
  title!: string

  @ApiProperty({ type: String })
  description!: string
}

export class SchoolProfileEditorialDto {
  @ApiProperty({ type: () => SchoolProfileHeroDto })
  hero!: SchoolProfileHeroDto

  @ApiProperty({ type: () => SchoolProfileAboutDto })
  about!: SchoolProfileAboutDto

  @ApiProperty({ type: () => SchoolProfileHighlightDto, isArray: true })
  highlights!: SchoolProfileHighlightDto[]

  @ApiProperty({ type: [String] })
  gravityPills!: string[]

  static fromDomain(domain: SchoolProfileEditorial): SchoolProfileEditorialDto {
    const dto = new SchoolProfileEditorialDto()
    dto.hero = {
      headline: domain.hero.headline,
      description: domain.hero.description,
      primaryCtaLabel: domain.hero.primaryCtaLabel,
      primaryCtaUrl: domain.hero.primaryCtaUrl,
      slides: domain.hero.slides.map((slide) => ({
        fileId: slide.fileId,
        builtInSrc: slide.builtInSrc,
        title: slide.title,
        caption: slide.caption,
        alt: slide.alt,
      })),
    }
    dto.about = {
      principalGreetingTitle: domain.about.principalGreetingTitle,
      principalGreetingBody: domain.about.principalGreetingBody,
      principalPhotoFileId: domain.about.principalPhotoFileId,
      history: domain.about.history,
      vision: domain.about.vision,
      missions: [...domain.about.missions],
      accreditation: domain.about.accreditation
        ? { ...domain.about.accreditation }
        : null,
      serviceHours: domain.about.serviceHours,
    }
    dto.highlights = domain.highlights.map((item) => ({ ...item }))
    dto.gravityPills = [...domain.gravityPills]
    return dto
  }
}

export class SchoolIdentityAddressPartsDto {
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
}

export class SchoolIdentitySocialMediaDto {
  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: String })
  baseUrl!: string

  @ApiProperty({ type: String })
  username!: string
}

export class SchoolIdentitySnapshotDto {
  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: String, nullable: true })
  surname!: string | null

  @ApiProperty({ enum: ['PRIVATE', 'PUBLIC'], nullable: true })
  status!: 'PRIVATE' | 'PUBLIC' | null

  @ApiProperty({ type: String, nullable: true })
  typeName!: string | null

  @ApiProperty({ type: String, nullable: true })
  email!: string | null

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null

  @ApiProperty({ type: String, nullable: true })
  website!: string | null

  @ApiProperty({ type: String, nullable: true })
  nsm!: string | null

  @ApiProperty({ type: String, nullable: true })
  npsn!: string | null

  @ApiProperty({ type: String, nullable: true })
  address!: string | null

  @ApiProperty({ type: Number, nullable: true })
  latitude!: number | null

  @ApiProperty({ type: Number, nullable: true })
  longitude!: number | null

  @ApiProperty({ type: () => SchoolIdentityAddressPartsDto, nullable: true })
  addressParts!: SchoolIdentityAddressPartsDto | null

  @ApiProperty({ type: () => SchoolIdentitySocialMediaDto, isArray: true })
  socialMedias!: SchoolIdentitySocialMediaDto[]

  static fromDomain(domain: SchoolIdentitySnapshot): SchoolIdentitySnapshotDto {
    const dto = new SchoolIdentitySnapshotDto()
    dto.name = domain.name
    dto.surname = domain.surname
    dto.status = domain.status
    dto.typeName = domain.typeName
    dto.email = domain.email
    dto.phone = domain.phone
    dto.website = domain.website
    dto.nsm = domain.nsm
    dto.npsn = domain.npsn
    dto.address = domain.address
    dto.latitude = domain.latitude
    dto.longitude = domain.longitude
    dto.addressParts = domain.addressParts ? { ...domain.addressParts } : null
    dto.socialMedias = domain.socialMedias.map((item) => ({ ...item }))
    return dto
  }
}

export class SchoolAcademicYearDto {
  @ApiProperty({ type: String })
  name!: string
}

export class SchoolAcademicSubjectDto {
  @ApiProperty({ type: String, nullable: true })
  code!: string | null

  @ApiProperty({ type: String })
  name!: string
}

export class SchoolAcademicSubjectGroupDto {
  @ApiProperty({ type: String })
  label!: string

  @ApiProperty({ type: () => SchoolAcademicSubjectDto, isArray: true })
  subjects!: SchoolAcademicSubjectDto[]
}

export class SchoolAcademicGradeDto {
  @ApiProperty({ type: String })
  id!: string

  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: Number })
  level!: number

  @ApiProperty({ type: String, nullable: true })
  curriculumName!: string | null

  @ApiProperty({ type: () => SchoolAcademicSubjectGroupDto, isArray: true })
  subjectGroups!: SchoolAcademicSubjectGroupDto[]
}

export class SchoolAcademicExtracurricularDto {
  @ApiProperty({ type: String })
  id!: string

  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: String, nullable: true })
  description!: string | null
}

export class SchoolAcademicSnapshotDto {
  @ApiProperty({ type: () => SchoolAcademicYearDto, nullable: true })
  academicYear!: SchoolAcademicYearDto | null

  @ApiProperty({ type: [String] })
  curricula!: string[]

  @ApiProperty({ type: String, nullable: true })
  primaryCurriculumName!: string | null

  @ApiProperty({ type: Number })
  classroomCount!: number

  @ApiProperty({ type: [String] })
  classrooms!: string[]

  @ApiProperty({ type: Number })
  subjectCount!: number

  @ApiProperty({ type: () => SchoolAcademicGradeDto, isArray: true })
  grades!: SchoolAcademicGradeDto[]

  @ApiProperty({ type: () => SchoolAcademicExtracurricularDto, isArray: true })
  extracurriculars!: SchoolAcademicExtracurricularDto[]

  static fromDomain(domain: SchoolAcademicSnapshot): SchoolAcademicSnapshotDto {
    const dto = new SchoolAcademicSnapshotDto()
    dto.academicYear = domain.academicYear ? { ...domain.academicYear } : null
    dto.curricula = [...domain.curricula]
    dto.primaryCurriculumName = domain.primaryCurriculumName
    dto.classroomCount = domain.classroomCount
    dto.classrooms = [...domain.classrooms]
    dto.subjectCount = domain.subjectCount
    dto.grades = domain.grades.map((grade) => ({
      ...grade,
      subjectGroups: grade.subjectGroups.map((group) => ({
        label: group.label,
        subjects: group.subjects.map((subject) => ({ ...subject })),
      })),
    }))
    dto.extracurriculars = domain.extracurriculars.map((item) => ({ ...item }))
    return dto
  }
}

export class SchoolLeadershipMemberDto {
  @ApiProperty({ type: String })
  userId!: string

  @ApiProperty({ type: String, nullable: true })
  name!: string | null

  @ApiProperty({ type: String })
  positionName!: string
}

export class SchoolHrSnapshotDto {
  @ApiProperty({ type: Number })
  totalEmployees!: number

  @ApiProperty({ type: Number })
  teacherCount!: number

  @ApiProperty({ type: Number })
  staffCount!: number

  @ApiProperty({ type: () => SchoolLeadershipMemberDto, isArray: true })
  leadership!: SchoolLeadershipMemberDto[]

  static fromDomain(domain: SchoolHrSnapshot): SchoolHrSnapshotDto {
    const dto = new SchoolHrSnapshotDto()
    dto.totalEmployees = domain.totalEmployees
    dto.teacherCount = domain.teacherCount
    dto.staffCount = domain.staffCount
    dto.leadership = domain.leadership.map((item) => ({ ...item }))
    return dto
  }
}

export class SchoolStudentSnapshotDto {
  @ApiProperty({ type: Number })
  activeStudentCount!: number

  @ApiProperty({ type: Number })
  graduatedStudentCount!: number

  static fromDomain(domain: SchoolStudentSnapshot): SchoolStudentSnapshotDto {
    const dto = new SchoolStudentSnapshotDto()
    dto.activeStudentCount = domain.activeStudentCount
    dto.graduatedStudentCount = domain.graduatedStudentCount
    return dto
  }
}

export class SchoolLiveSnapshotDto {
  @ApiProperty({ type: () => SchoolIdentitySnapshotDto, nullable: true })
  identity!: SchoolIdentitySnapshotDto | null

  @ApiProperty({ type: () => SchoolAcademicSnapshotDto, nullable: true })
  academic!: SchoolAcademicSnapshotDto | null

  @ApiProperty({ type: () => SchoolHrSnapshotDto, nullable: true })
  hr!: SchoolHrSnapshotDto | null

  @ApiProperty({ type: () => SchoolStudentSnapshotDto, nullable: true })
  student!: SchoolStudentSnapshotDto | null

  @ApiProperty({ type: String, format: 'date-time' })
  syncedAt!: string

  static fromDomain(domain: SchoolSnapshot): SchoolLiveSnapshotDto {
    const dto = new SchoolLiveSnapshotDto()
    dto.identity = domain.identity
      ? SchoolIdentitySnapshotDto.fromDomain(domain.identity)
      : null
    dto.academic = domain.academic
      ? SchoolAcademicSnapshotDto.fromDomain(domain.academic)
      : null
    dto.hr = domain.hr ? SchoolHrSnapshotDto.fromDomain(domain.hr) : null
    dto.student = domain.student
      ? SchoolStudentSnapshotDto.fromDomain(domain.student)
      : null
    dto.syncedAt = domain.syncedAt
    return dto
  }
}

export class PublicSchoolProfileResponseDto {
  @ApiProperty({ type: () => SchoolProfileEditorialDto })
  editorial!: SchoolProfileEditorialDto

  @ApiProperty({ type: () => SchoolIdentitySnapshotDto, nullable: true })
  identity!: SchoolIdentitySnapshotDto | null

  @ApiProperty({ type: () => SchoolAcademicSnapshotDto, nullable: true })
  academic!: SchoolAcademicSnapshotDto | null

  @ApiProperty({ type: () => SchoolHrSnapshotDto, nullable: true })
  hr!: SchoolHrSnapshotDto | null

  @ApiProperty({ type: () => SchoolStudentSnapshotDto, nullable: true })
  student!: SchoolStudentSnapshotDto | null

  @ApiProperty({ type: String, format: 'date-time' })
  syncedAt!: string

  static fromDomain(
    domain: PublicSchoolProfileResult,
  ): PublicSchoolProfileResponseDto {
    const dto = new PublicSchoolProfileResponseDto()
    dto.editorial = SchoolProfileEditorialDto.fromDomain(domain.editorial)
    dto.identity = domain.identity
      ? SchoolIdentitySnapshotDto.fromDomain(domain.identity)
      : null
    dto.academic = domain.academic
      ? SchoolAcademicSnapshotDto.fromDomain(domain.academic)
      : null
    dto.hr = domain.hr ? SchoolHrSnapshotDto.fromDomain(domain.hr) : null
    dto.student = domain.student
      ? SchoolStudentSnapshotDto.fromDomain(domain.student)
      : null
    dto.syncedAt = domain.syncedAt
    return dto
  }
}

export class AdminSchoolProfileResponseDto {
  @ApiProperty({ type: () => SchoolProfileEditorialDto, nullable: true })
  draft!: SchoolProfileEditorialDto | null

  @ApiProperty({ type: () => SchoolProfileEditorialDto, nullable: true })
  published!: SchoolProfileEditorialDto | null

  @ApiProperty({ type: () => SchoolProfileEditorialDto })
  defaults!: SchoolProfileEditorialDto

  @ApiProperty({ type: () => SchoolLiveSnapshotDto })
  liveSnapshot!: SchoolLiveSnapshotDto

  @ApiProperty({ type: Boolean })
  hasUnpublishedChanges!: boolean

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  publishedAt!: string | null

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  draftUpdatedAt!: string | null

  static fromDomain(
    domain: AdminSchoolProfileResult,
  ): AdminSchoolProfileResponseDto {
    const dto = new AdminSchoolProfileResponseDto()
    dto.draft = domain.draft
      ? SchoolProfileEditorialDto.fromDomain(domain.draft)
      : null
    dto.published = domain.published
      ? SchoolProfileEditorialDto.fromDomain(domain.published)
      : null
    dto.defaults = SchoolProfileEditorialDto.fromDomain(domain.defaults)
    dto.liveSnapshot = SchoolLiveSnapshotDto.fromDomain(domain.liveSnapshot)
    dto.hasUnpublishedChanges = domain.hasUnpublishedChanges
    dto.publishedAt = domain.publishedAt
      ? domain.publishedAt.toISOString()
      : null
    dto.draftUpdatedAt = domain.draftUpdatedAt
      ? domain.draftUpdatedAt.toISOString()
      : null
    return dto
  }
}
