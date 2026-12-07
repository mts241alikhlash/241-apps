import { ApiProperty } from '@nestjs/swagger'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import {
  LETTER_LAYOUT_TYPES,
  type LetterLayoutType,
  OUTGOING_LETTER_MODES,
  OUTGOING_LETTER_STATUSES,
  type OutgoingLetterMode,
  type OutgoingLetterStatus,
} from '../../../../shared/domain/enums.js'
import { DecreeSectionsDto } from '../../../../template/presentation/http/dto/decree-sections.dto.js'
import type {
  LetterheadSnapshot,
  OutgoingLetterRecord,
  SignerSnapshot,
} from '../../../domain/entities/outgoing-letter.entity.js'

export class LetterheadSnapshotDto {
  @ApiProperty() institutionCode!: string
  @ApiProperty() defaultCity!: string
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

  static fromDomain(snapshot: LetterheadSnapshot): LetterheadSnapshotDto {
    const dto = new LetterheadSnapshotDto()
    dto.institutionCode = snapshot.institutionCode
    dto.defaultCity = snapshot.defaultCity
    dto.arabicInstitutionName = snapshot.arabicInstitutionName
    dto.institutionTitle = snapshot.institutionTitle
    dto.addressLines = snapshot.addressLines
    dto.phone = snapshot.phone
    dto.email = snapshot.email
    dto.accreditationBar = snapshot.accreditationBar
    dto.logoStorageKey = snapshot.logoStorageKey
    dto.stampStorageKey = snapshot.stampStorageKey
    dto.basmalahStorageKey = snapshot.basmalahStorageKey
    dto.closingMottoArabic = snapshot.closingMottoArabic
    return dto
  }
}

export class SignerSnapshotDto {
  @ApiProperty() name!: string
  @ApiProperty() title!: string
  @ApiProperty({ type: String, nullable: true }) nip!: string | null
  @ApiProperty({ type: String, nullable: true })
  signatureStorageKey!: string | null

  static fromDomain(snapshot: SignerSnapshot): SignerSnapshotDto {
    const dto = new SignerSnapshotDto()
    dto.name = snapshot.name
    dto.title = snapshot.title
    dto.nip = snapshot.nip
    dto.signatureStorageKey = snapshot.signatureStorageKey
    return dto
  }
}

export class OutgoingLetterResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  templateId!: string | null
  @ApiProperty({ enum: OUTGOING_LETTER_MODES }) mode!: OutgoingLetterMode
  @ApiProperty({ enum: OUTGOING_LETTER_STATUSES }) status!: OutgoingLetterStatus
  @ApiProperty({ enum: LETTER_LAYOUT_TYPES }) layoutType!: LetterLayoutType
  @ApiProperty() letterYear!: number
  @ApiProperty({ type: Number, nullable: true }) sequenceNumber!: number | null
  @ApiProperty({ type: String, nullable: true }) letterNumber!: string | null
  @ApiProperty({ format: 'date-time' }) letterDate!: string
  @ApiProperty({ type: String, nullable: true }) hijriDateText!: string | null
  @ApiProperty() city!: string
  @ApiProperty() subject!: string
  @ApiProperty({ type: String, nullable: true })
  recipientSummary!: string | null
  @ApiProperty() attachmentLabel!: string
  @ApiProperty() showRecipientBlock!: boolean
  @ApiProperty({ type: String, nullable: true }) recipientHtml!: string | null
  @ApiProperty() showBasmalah!: boolean
  @ApiProperty() showHijriDate!: boolean
  @ApiProperty() showClosingMotto!: boolean
  @ApiProperty({ type: String, nullable: true }) bodyHtml!: string | null
  @ApiProperty({ type: DecreeSectionsDto, nullable: true })
  decreeSections!: DecreeSectionsDto | null
  @ApiProperty() hasAppendix!: boolean
  @ApiProperty({ type: String, nullable: true }) appendixTitle!: string | null
  @ApiProperty({ type: String, nullable: true }) appendixHtml!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  signerId!: string | null
  @ApiProperty() useDigitalSignature!: boolean
  @ApiProperty() useDigitalStamp!: boolean
  @ApiProperty({ type: String, nullable: true })
  subjectEntityType!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  subjectEntityId!: string | null
  @ApiProperty({ type: LetterheadSnapshotDto, nullable: true })
  letterheadSnapshot!: LetterheadSnapshotDto | null
  @ApiProperty({ type: SignerSnapshotDto, nullable: true })
  signerSnapshot!: SignerSnapshotDto | null
  @ApiProperty({ type: String, nullable: true })
  archiveFileStorageKey!: string | null
  @ApiProperty({ type: String, nullable: true })
  archiveFileOriginalName!: string | null
  @ApiProperty({ type: String, nullable: true })
  archiveFileMimeType!: string | null
  @ApiProperty({ type: Number, nullable: true })
  archiveFileSizeBytes!: number | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  issuedAt!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  issuedById!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  voidedAt!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  voidedById!: string | null
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ type: String, nullable: true }) notes!: string | null
  @ApiProperty({ format: 'uuid' }) createdById!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  updatedById!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: OutgoingLetterRecord): OutgoingLetterResponseDto {
    const dto = new OutgoingLetterResponseDto()
    dto.id = entity.id
    dto.categoryId = entity.categoryId
    dto.templateId = entity.templateId
    dto.mode = entity.mode
    dto.status = entity.status
    dto.layoutType = entity.layoutType
    dto.letterYear = entity.letterYear
    dto.sequenceNumber = entity.sequenceNumber
    dto.letterNumber = entity.letterNumber
    dto.letterDate = entity.letterDate.toISOString()
    dto.hijriDateText = entity.hijriDateText
    dto.city = entity.city
    dto.subject = entity.subject
    dto.recipientSummary = entity.recipientSummary
    dto.attachmentLabel = entity.attachmentLabel
    dto.showRecipientBlock = entity.showRecipientBlock
    dto.recipientHtml = entity.recipientHtml
    dto.showBasmalah = entity.showBasmalah
    dto.showHijriDate = entity.showHijriDate
    dto.showClosingMotto = entity.showClosingMotto
    dto.bodyHtml = entity.bodyHtml
    dto.decreeSections = entity.decreeSections
      ? DecreeSectionsDto.fromDomain(entity.decreeSections)
      : null
    dto.hasAppendix = entity.hasAppendix
    dto.appendixTitle = entity.appendixTitle
    dto.appendixHtml = entity.appendixHtml
    dto.signerId = entity.signerId
    dto.useDigitalSignature = entity.useDigitalSignature
    dto.useDigitalStamp = entity.useDigitalStamp
    dto.subjectEntityType = entity.subjectEntityType
    dto.subjectEntityId = entity.subjectEntityId
    dto.letterheadSnapshot = entity.letterheadSnapshot
      ? LetterheadSnapshotDto.fromDomain(entity.letterheadSnapshot)
      : null
    dto.signerSnapshot = entity.signerSnapshot
      ? SignerSnapshotDto.fromDomain(entity.signerSnapshot)
      : null
    dto.archiveFileStorageKey = entity.archiveFileStorageKey
    dto.archiveFileOriginalName = entity.archiveFileOriginalName
    dto.archiveFileMimeType = entity.archiveFileMimeType
    dto.archiveFileSizeBytes = entity.archiveFileSizeBytes
    dto.issuedAt = entity.issuedAt ? entity.issuedAt.toISOString() : null
    dto.issuedById = entity.issuedById
    dto.voidedAt = entity.voidedAt ? entity.voidedAt.toISOString() : null
    dto.voidedById = entity.voidedById
    dto.voidReason = entity.voidReason
    dto.notes = entity.notes
    dto.createdById = entity.createdById
    dto.updatedById = entity.updatedById
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class OutgoingLetterPaginationMetaDto {
  @ApiProperty() page!: number
  @ApiProperty() limit!: number
  @ApiProperty() total!: number
  @ApiProperty() totalPages!: number
}

export class OutgoingLetterListResponseDto {
  @ApiProperty({ type: () => [OutgoingLetterResponseDto] })
  data!: OutgoingLetterResponseDto[]

  @ApiProperty({ type: () => OutgoingLetterPaginationMetaDto })
  meta!: OutgoingLetterPaginationMetaDto

  static fromDomain(
    result: PaginatedResponse<OutgoingLetterRecord>,
  ): OutgoingLetterListResponseDto {
    const dto = new OutgoingLetterListResponseDto()
    dto.data = result.data.map((letter) =>
      OutgoingLetterResponseDto.fromDomain(letter),
    )
    dto.meta = result.meta
    return dto
  }
}
