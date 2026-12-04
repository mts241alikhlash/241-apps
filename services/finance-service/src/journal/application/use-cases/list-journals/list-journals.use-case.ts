import { BadRequestException, Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type {
  JournalSourceType,
  JournalStatus,
} from '../../../../shared/domain/enums.js'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import {
  IJournalRepository,
  type JournalSortKey,
  type SortOrder,
} from '../../../domain/repositories/journal.repository.js'

export interface ListJournalsInput {
  page?: number
  limit?: number
  sortBy?: JournalSortKey
  sortOrder?: SortOrder
  fromDate?: Date
  toDate?: Date
  sourceType?: JournalSourceType
  status?: JournalStatus
  fundId?: string
  accountId?: string
}

@Injectable()
export class ListJournalsUseCase {
  constructor(private readonly journals: IJournalRepository) {}

  async execute(
    input: ListJournalsInput,
  ): Promise<PaginatedResponse<JournalEntryRecord>> {
    if (input.fromDate && input.toDate && input.fromDate > input.toDate) {
      throw new BadRequestException('fromDate must not be after toDate')
    }

    return this.journals.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 10,
      sortBy: input.sortBy ?? 'entryDate',
      sortOrder: input.sortOrder ?? 'desc',
      fromDate: input.fromDate,
      toDate: input.toDate,
      sourceType: input.sourceType,
      status: input.status,
      fundId: input.fundId,
      accountId: input.accountId,
    })
  }
}
