import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import type { StudentBillRecord } from '../../../../bill/domain/entities/bill.entity.js'
import {
  type BillSortKey,
  IBillRepository,
  type SortOrder,
} from '../../../../bill/domain/repositories/bill.repository.js'
import { toWibDate } from '../../../../shared/domain/date.policy.js'
import type { BillStatus } from '../../../../shared/domain/enums.js'

export interface ListMeBillsInput {
  payerUserId: string
  page?: number
  limit?: number
  sortBy?: BillSortKey
  sortOrder?: SortOrder
  status?: BillStatus
  overdueOnly?: boolean
  academicYearId?: string
}

@Injectable()
export class ListMeBillsUseCase {
  constructor(
    private readonly bills: IBillRepository,
    private readonly config: ConfigService,
  ) {}

  execute(
    input: ListMeBillsInput,
  ): Promise<PaginatedResponse<StudentBillRecord>> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    return this.bills.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 10,
      sortBy: input.sortBy ?? 'issueDate',
      sortOrder: input.sortOrder ?? 'desc',
      payerUserId: input.payerUserId,
      status: input.status,
      overdueOnly: input.overdueOnly,
      todayWib: input.overdueOnly ? toWibDate(new Date(), timeZone) : undefined,
      academicYearId: input.academicYearId,
    })
  }
}
