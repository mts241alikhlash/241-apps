import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { OutgoingLetterStatus } from '../../../../shared/domain/enums.js'
import type {
  OutgoingLetterRecord,
  OutgoingLetterSortField,
  SortOrder,
} from '../../../domain/entities/outgoing-letter.entity.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

export interface ListOutgoingLettersInput {
  page?: number
  limit?: number
  year?: number
  categoryId?: string
  status?: OutgoingLetterStatus
  search?: string
  sortBy?: OutgoingLetterSortField
  sortOrder?: SortOrder
}

@Injectable()
export class ListOutgoingLettersUseCase {
  constructor(private readonly letters: IOutgoingLetterRepository) {}

  async execute(
    input: ListOutgoingLettersInput,
  ): Promise<PaginatedResponse<OutgoingLetterRecord>> {
    const page = input.page ?? 1
    const limit = input.limit ?? 10
    const sortBy = input.sortBy ?? 'letterDate'
    const sortOrder = input.sortOrder ?? 'desc'

    const result = await this.letters.findPage({
      page,
      limit,
      year: input.year,
      categoryId: input.categoryId,
      status: input.status,
      search: input.search,
      sortBy,
      sortOrder,
    })

    return {
      data: result.data,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / result.limit),
      },
    }
  }
}
