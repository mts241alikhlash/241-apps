import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { StudentPaymentRecord } from '../../../../payment/domain/entities/payment.entity.js'
import {
  IPaymentRepository,
  type PaymentSortKey,
  type SortOrder,
} from '../../../../payment/domain/repositories/payment.repository.js'
import type { PaymentStatus } from '../../../../shared/domain/enums.js'

export interface ListMePaymentsInput {
  payerUserId: string
  page?: number
  limit?: number
  sortBy?: PaymentSortKey
  sortOrder?: SortOrder
  fromDate?: Date
  toDate?: Date
  status?: PaymentStatus
}

@Injectable()
export class ListMePaymentsUseCase {
  constructor(private readonly payments: IPaymentRepository) {}

  execute(
    input: ListMePaymentsInput,
  ): Promise<PaginatedResponse<StudentPaymentRecord>> {
    return this.payments.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 10,
      sortBy: input.sortBy ?? 'paymentDate',
      sortOrder: input.sortOrder ?? 'desc',
      payerUserId: input.payerUserId,
      fromDate: input.fromDate,
      toDate: input.toDate,
      status: input.status,
    })
  }
}
