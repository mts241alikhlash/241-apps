import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { StudentSavingsTransactionRecord } from '../../../domain/entities/savings.entity.js'
import {
  ISavingsReadPort,
  type SavingsAccountTotalsRecord,
} from '../../../domain/repositories/savings-read.port.js'
import {
  readAllSavingsAccountsWithTotals,
  readAllSavingsTransactionsByAccountId,
} from './prisma-savings.reader.js'

@Injectable()
export class PrismaSavingsReadAdapter extends ISavingsReadPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  findAllAccountsWithTotals(filter?: {
    userIds?: readonly string[]
    isActive?: boolean
    asOfDate?: Date
  }): Promise<SavingsAccountTotalsRecord[]> {
    return readAllSavingsAccountsWithTotals(this.prisma, filter)
  }

  findAllTransactionsByAccountId(
    savingsAccountId: string,
    filter?: { fromDate?: Date; toDate?: Date },
  ): Promise<StudentSavingsTransactionRecord[]> {
    return readAllSavingsTransactionsByAccountId(
      this.prisma,
      savingsAccountId,
      filter,
    )
  }
}
