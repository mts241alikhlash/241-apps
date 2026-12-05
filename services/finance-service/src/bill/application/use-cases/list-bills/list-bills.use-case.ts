import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { toWibDate } from '../../../../shared/domain/date.policy.js'
import type { BillStatus, PayerKind } from '../../../../shared/domain/enums.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import {
  type BillSortKey,
  IBillRepository,
  type SortOrder,
} from '../../../domain/repositories/bill.repository.js'

export interface ListBillsInput {
  page?: number
  limit?: number
  sortBy?: BillSortKey
  sortOrder?: SortOrder
  payerUserId?: string
  payerKind?: PayerKind
  fundId?: string
  academicYearId?: string
  semesterId?: string
  status?: BillStatus
  overdueOnly?: boolean
  isOpeningBalance?: boolean
  periodYear?: number
  periodMonth?: number
  search?: string
}

@Injectable()
export class ListBillsUseCase {
  constructor(
    private readonly bills: IBillRepository,
    private readonly config: ConfigService,
  ) {}

  async execute(
    input: ListBillsInput,
  ): Promise<PaginatedResponse<StudentBillRecord>> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    return this.bills.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 10,
      sortBy: input.sortBy ?? 'issueDate',
      sortOrder: input.sortOrder ?? 'desc',
      payerUserId: input.payerUserId,
      payerKind: input.payerKind,
      fundId: input.fundId,
      academicYearId: input.academicYearId,
      semesterId: input.semesterId,
      status: input.status,
      overdueOnly: input.overdueOnly,
      todayWib: input.overdueOnly ? toWibDate(new Date(), timeZone) : undefined,
      isOpeningBalance: input.isOpeningBalance,
      periodYear: input.periodYear,
      periodMonth: input.periodMonth,
      search: input.search,
    })
  }
}
