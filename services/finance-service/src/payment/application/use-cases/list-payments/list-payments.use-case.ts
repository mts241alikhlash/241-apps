import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { PaymentStatus } from '../../../../shared/domain/enums.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import {
  IPaymentRepository,
  type PaymentSortKey,
  type SortOrder,
} from '../../../domain/repositories/payment.repository.js'

export interface ListPaymentsInput {
  page?: number
  limit?: number
  sortBy?: PaymentSortKey
  sortOrder?: SortOrder
  payerUserId?: string
  fromDate?: Date
  toDate?: Date
  cashAccountId?: string
  status?: PaymentStatus
}

@Injectable()
export class ListPaymentsUseCase {
  constructor(private readonly payments: IPaymentRepository) {}

  async execute(
    input: ListPaymentsInput,
  ): Promise<PaginatedResponse<StudentPaymentRecord>> {
    return this.payments.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 10,
      sortBy: input.sortBy ?? 'paymentDate',
      sortOrder: input.sortOrder ?? 'desc',
      payerUserId: input.payerUserId,
      fromDate: input.fromDate,
      toDate: input.toDate,
      cashAccountId: input.cashAccountId,
      status: input.status,
    })
  }
}
