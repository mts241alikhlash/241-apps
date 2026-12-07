import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { IncomingLetterUrgency } from '../../../../shared/domain/enums.js'
import { normalizeNullableText } from '../../../../shared/domain/text-normalization.policy.js'
import type {
  IncomingDispositionStatusFilter,
  IncomingLetterRecord,
  IncomingLetterSortField,
  IncomingSortOrder,
} from '../../../domain/entities/incoming-letter.entity.js'
import { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'

export interface ListIncomingLettersInput {
  page?: number
  limit?: number
  year?: number
  urgency?: IncomingLetterUrgency
  dispositionStatus?: IncomingDispositionStatusFilter
  search?: string
  sortBy?: IncomingLetterSortField
  sortOrder?: IncomingSortOrder
}

@Injectable()
export class ListIncomingLettersUseCase {
  constructor(private readonly incomingLetters: IIncomingLetterRepository) {}

  async execute(
    input: ListIncomingLettersInput,
  ): Promise<PaginatedResponse<IncomingLetterRecord>> {
    const page = input.page ?? 1
    const limit = input.limit ?? 10
    const sortBy = input.sortBy ?? 'receivedDate'
    const sortOrder = input.sortOrder ?? 'desc'

    const result = await this.incomingLetters.findPage({
      page,
      limit,
      year: input.year,
      urgency: input.urgency,
      dispositionStatus: input.dispositionStatus,
      search: normalizeNullableText(input.search) ?? undefined,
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
