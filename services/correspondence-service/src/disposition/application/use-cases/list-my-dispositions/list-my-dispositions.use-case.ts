import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { DispositionStatus } from '../../../../shared/domain/enums.js'
import { normalizeNullableText } from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'

export interface ListMyDispositionsInput {
  assigneeUserId: string
  page?: number
  limit?: number
  status?: DispositionStatus
  search?: string
}

@Injectable()
export class ListMyDispositionsUseCase {
  constructor(private readonly dispositions: ILetterDispositionRepository) {}

  async execute(
    input: ListMyDispositionsInput,
  ): Promise<PaginatedResponse<LetterDispositionWithLetterRecord>> {
    const page = input.page ?? 1
    const limit = input.limit ?? 10

    const result = await this.dispositions.findPageByAssignee(
      input.assigneeUserId,
      {
        page,
        limit,
        status: input.status,
        search: normalizeNullableText(input.search) ?? undefined,
      },
    )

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
