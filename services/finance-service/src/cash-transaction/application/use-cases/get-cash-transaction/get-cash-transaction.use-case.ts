import { Injectable, NotFoundException } from '@nestjs/common'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'

@Injectable()
export class GetCashTransactionUseCase {
  constructor(private readonly transactions: ICashTransactionRepository) {}

  async execute(id: string): Promise<CashTransactionRecord> {
    const found = await this.transactions.findById(id)
    if (!found) {
      throw new NotFoundException('Cash transaction not found')
    }
    return found
  }
}
