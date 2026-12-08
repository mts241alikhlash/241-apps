import { ApiProperty } from '@nestjs/swagger'
import {
  LETTER_LAYOUT_TYPES,
  type LetterLayoutType,
} from '../../../../shared/domain/enums.js'
import type {
  CategorySequenceRecord,
  LetterCategoryRecord,
  LetterCategoryWithSequenceRecord,
} from '../../../domain/entities/letter-category.entity.js'

export class LetterCategoryResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'Tugas' }) name!: string
  @ApiProperty({ example: 'STug' }) code!: string
  @ApiProperty({ enum: LETTER_LAYOUT_TYPES }) defaultLayout!: LetterLayoutType
  @ApiProperty({ type: String, nullable: true }) numberPattern!: string | null
  @ApiProperty({ example: 3 }) sequencePadding!: number
  @ApiProperty({ type: String, nullable: true }) description!: string | null
  @ApiProperty() isActive!: boolean
  @ApiProperty({ example: 1 }) sortOrder!: number
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(entity: LetterCategoryRecord): LetterCategoryResponseDto {
    const dto = new LetterCategoryResponseDto()
    dto.id = entity.id
    dto.name = entity.name
    dto.code = entity.code
    dto.defaultLayout = entity.defaultLayout
    dto.numberPattern = entity.numberPattern
    dto.sequencePadding = entity.sequencePadding
    dto.description = entity.description
    dto.isActive = entity.isActive
    dto.sortOrder = entity.sortOrder
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    return dto
  }
}

export class LetterCategoryWithSequenceResponseDto extends LetterCategoryResponseDto {
  @ApiProperty({ example: 2026 }) sequenceYear!: number
  @ApiProperty({ example: 22 }) lastNumber!: number

  static override fromDomain(
    entity: LetterCategoryWithSequenceRecord,
  ): LetterCategoryWithSequenceResponseDto {
    const dto = new LetterCategoryWithSequenceResponseDto()
    Object.assign(dto, LetterCategoryResponseDto.fromDomain(entity))
    dto.sequenceYear = entity.sequenceYear
    dto.lastNumber = entity.lastNumber
    return dto
  }
}

export class CategorySequenceResponseDto {
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ example: 2026 }) year!: number
  @ApiProperty({ example: 22 }) lastNumber!: number

  static fromDomain(
    entity: CategorySequenceRecord,
  ): CategorySequenceResponseDto {
    const dto = new CategorySequenceResponseDto()
    dto.categoryId = entity.categoryId
    dto.year = entity.year
    dto.lastNumber = entity.lastNumber
    return dto
  }
}
