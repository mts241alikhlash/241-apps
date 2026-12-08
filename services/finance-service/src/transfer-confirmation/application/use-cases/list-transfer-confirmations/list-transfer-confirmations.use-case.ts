import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { TransferConfirmationStatus } from '../../../../shared/domain/enums.js'
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'

export interface ListTransferConfirmationsInput {
  page?: number
  limit?: number
  payerUserId?: string
  status?: TransferConfirmationStatus
  targetCashAccountId?: string
  fromDate?: Date
  toDate?: Date
  search?: string
}

@Injectable()
export class ListTransferConfirmationsUseCase {
  constructor(
    private readonly confirmations: ITransferConfirmationRepository,
  ) {}

  execute(
    input: ListTransferConfirmationsInput,
  ): Promise<PaginatedResponse<TransferConfirmationRecord>> {
    return this.confirmations.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 20,
      payerUserId: input.payerUserId,
      status: input.status,
      targetCashAccountId: input.targetCashAccountId,
      fromDate: input.fromDate,
      toDate: input.toDate,
      search: input.search,
    })
  }
}
