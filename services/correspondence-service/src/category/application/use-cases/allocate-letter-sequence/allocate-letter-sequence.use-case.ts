import { Injectable, NotFoundException } from '@nestjs/common'
import {
  type CategorySequenceTx,
  ILetterCategoryRepository,
} from '../../../domain/repositories/letter-category.repository.js'

export interface AllocateLetterSequenceInput {
  categoryId: string
  year: number
  tx?: CategorySequenceTx
}

@Injectable()
export class AllocateLetterSequenceUseCase {
  constructor(private readonly categories: ILetterCategoryRepository) {}

  async execute(input: AllocateLetterSequenceInput): Promise<number> {
    const existing = await this.categories.findById(input.categoryId)
    if (!existing) {
      throw new NotFoundException('Kategori surat tidak ditemukan')
    }
    return this.categories.allocateNextSequence(
      input.tx,
      existing.id,
      input.year,
    )
  }
}
