import { Injectable } from '@nestjs/common'
import type { PaginatedResponse } from '@mts241alikhlash/nest-core/domain'
import { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { CashierDepositStatus } from '../../../../shared/domain/enums.js'
import type { CashierDepositRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { enrichCashierDeposits } from '../../services/cashier-deposit-counterparty.helper.js'

export interface ListCashierDepositsInput {
  page?: number
  limit?: number
  status?: CashierDepositStatus
  submittedBy?: string
  fromDate?: Date
  toDate?: Date
  search?: string
}

@Injectable()
export class ListCashierDepositsUseCase {
  constructor(
    private readonly deposits: ICashierDepositRepository,
    private readonly studentLookup: IStudentLookupPort,
  ) {}

  async execute(
    input: ListCashierDepositsInput,
  ): Promise<PaginatedResponse<CashierDepositRecord>> {
    const result = await this.deposits.findPaginated({
      page: input.page ?? 1,
      limit: input.limit ?? 20,
      status: input.status,
      submittedBy: input.submittedBy,
      fromDate: input.fromDate,
      toDate: input.toDate,
      search: input.search,
    })
    return {
      ...result,
      data: await enrichCashierDeposits(result.data, this.studentLookup),
    }
  }
}
