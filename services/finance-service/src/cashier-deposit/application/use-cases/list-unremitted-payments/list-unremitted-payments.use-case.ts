import { Injectable } from '@nestjs/common'
import { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { CashierDepositSourceType } from '../../../../shared/domain/enums.js'
import type { UnremittedCashReceiptRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { enrichUnremittedReceipts } from '../../services/cashier-deposit-counterparty.helper.js'

export interface ListUnremittedPaymentsInput {
  sourceType?: CashierDepositSourceType
  receivedBy?: string
  cashAccountId?: string
  fromDate?: Date
  toDate?: Date
  search?: string
}

@Injectable()
export class ListUnremittedPaymentsUseCase {
  constructor(
    private readonly deposits: ICashierDepositRepository,
    private readonly studentLookup: IStudentLookupPort,
  ) {}

  async execute(
    input: ListUnremittedPaymentsInput,
  ): Promise<UnremittedCashReceiptRecord[]> {
    const trimmedSearch = input.search?.trim()
    let savingsSearchUserIds: string[] | undefined
    if (
      trimmedSearch &&
      (!input.sourceType || input.sourceType === 'SAVINGS_DEPOSIT')
    ) {
      try {
        const matched = await this.studentLookup.searchStudents({
          search: trimmedSearch,
          limit: 200,
        })
        if (matched.length > 0) {
          savingsSearchUserIds = [...new Set(matched.map((row) => row.userId))]
        }
      } catch {
        savingsSearchUserIds = undefined
      }
    }

    const rows = await this.deposits.findUnremittedCashReceipts({
      sourceType: input.sourceType,
      receivedBy: input.receivedBy,
      cashAccountId: input.cashAccountId,
      fromDate: input.fromDate,
      toDate: input.toDate,
      search: input.search,
      ...(savingsSearchUserIds ? { savingsSearchUserIds } : {}),
    })

    return enrichUnremittedReceipts(rows, this.studentLookup)
  }
}
