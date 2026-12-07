import type { LetterLayoutType } from '../../../shared/domain/enums.js'

export interface LetterCategoryRecord {
  id: string
  name: string
  code: string
  defaultLayout: LetterLayoutType
  numberPattern: string | null
  sequencePadding: number
  description: string | null
  isActive: boolean
  sortOrder: number
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}

export interface LetterCategoryWithSequenceRecord extends LetterCategoryRecord {
  sequenceYear: number
  lastNumber: number
}

export interface CategorySequenceRecord {
  categoryId: string
  year: number
  lastNumber: number
}
