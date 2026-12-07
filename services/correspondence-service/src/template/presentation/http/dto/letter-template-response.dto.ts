import { ApiProperty } from '@nestjs/swagger'
import {
  LETTER_LAYOUT_TYPES,
  type LetterLayoutType,
  TEMPLATE_ENTITY_SOURCES,
  type TemplateEntitySource,
} from '../../../../shared/domain/enums.js'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import { DecreeSectionsDto } from './decree-sections.dto.js'

export class LetterTemplateResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ example: 'Pemberitahuan Umum' }) name!: string
  @ApiProperty({ enum: LETTER_LAYOUT_TYPES }) layoutType!: LetterLayoutType
  @ApiProperty({ enum: TEMPLATE_ENTITY_SOURCES })
  entitySource!: TemplateEntitySource
  @ApiProperty({ example: 'Pemberitahuan Kegiatan Madrasah' })
  defaultSubject!: string
  @ApiProperty({ example: '-' }) defaultAttachmentLabel!: string
  @ApiProperty() showRecipientBlock!: boolean
  @ApiProperty({ type: String, nullable: true })
  defaultRecipientHtml!: string | null
  @ApiProperty() showBasmalah!: boolean
  @ApiProperty() showHijriDate!: boolean
  @ApiProperty() showClosingMotto!: boolean
  @ApiProperty() bodyHtml!: string
  @ApiProperty({ type: DecreeSectionsDto, nullable: true })
  decreeSections!: DecreeSectionsDto | null
  @ApiProperty() hasAppendix!: boolean
  @ApiProperty({ type: String, nullable: true }) appendixTitle!: string | null
  @ApiProperty({ type: String, nullable: true }) appendixHtml!: string | null
  @ApiProperty() isActive!: boolean
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  createdById!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  updatedById!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: LetterTemplateRecord): LetterTemplateResponseDto {
    const dto = new LetterTemplateResponseDto()
    dto.id = entity.id
    dto.categoryId = entity.categoryId
    dto.name = entity.name
    dto.layoutType = entity.layoutType
    dto.entitySource = entity.entitySource
    dto.defaultSubject = entity.defaultSubject
    dto.defaultAttachmentLabel = entity.defaultAttachmentLabel
    dto.showRecipientBlock = entity.showRecipientBlock
    dto.defaultRecipientHtml = entity.defaultRecipientHtml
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
    dto.isActive = entity.isActive
    dto.createdById = entity.createdById
    dto.updatedById = entity.updatedById
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}
