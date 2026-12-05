import { Injectable, NotFoundException } from '@nestjs/common'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import { IBillRepository } from '../../../domain/repositories/bill.repository.js'

@Injectable()
export class GetBillUseCase {
  constructor(private readonly bills: IBillRepository) {}

  async execute(id: string): Promise<StudentBillRecord> {
    const bill = await this.bills.findById(id)
    if (!bill) {
      throw new NotFoundException('Bill not found')
    }
    return bill
  }
}
