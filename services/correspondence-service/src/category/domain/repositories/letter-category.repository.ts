import type { LetterLayoutType } from '../../../shared/domain/enums.js'
import type {
  LetterCategoryRecord,
  LetterCategoryWithSequenceRecord,
} from '../entities/letter-category.entity.js'

export interface CategorySequenceTx {
  readonly $queryRaw: unknown
}

export interface CreateLetterCategoryRepoInput {
  name: string
  code: string
  defaultLayout: LetterLayoutType
  numberPattern: string | null
  sequencePadding: number
  description: string | null
  isActive: boolean
  sortOrder: number
}

export interface UpdateLetterCategoryRepoInput {
  name?: string
  code?: string
  defaultLayout?: LetterLayoutType
  numberPattern?: string | null
  sequencePadding?: number
  description?: string | null
  isActive?: boolean
  sortOrder?: number
}

export abstract class ILetterCategoryRepository {
  abstract findAll(
    year?: number,
    includeInactive?: boolean,
  ): Promise<LetterCategoryWithSequenceRecord[]>
  abstract findById(id: string): Promise<LetterCategoryRecord | null>
  abstract findActiveByCode(code: string): Promise<LetterCategoryRecord | null>
  abstract create(
    input: CreateLetterCategoryRepoInput,
  ): Promise<LetterCategoryRecord>
  abstract update(
    id: string,
    input: UpdateLetterCategoryRepoInput,
  ): Promise<LetterCategoryRecord>
  abstract softDelete(id: string): Promise<void>
  abstract allocateNextSequence(
    tx: CategorySequenceTx | undefined,
    categoryId: string,
    year: number,
  ): Promise<number>
  abstract setSequenceOffset(
    categoryId: string,
    year: number,
    lastNumber: number,
  ): Promise<number>
  abstract findMaxUsedSequence(
    categoryId: string,
    year: number,
  ): Promise<number>
}
