import { Injectable, NotFoundException } from '@nestjs/common'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'

@Injectable()
export class GetPaymentUseCase {
  constructor(private readonly payments: IPaymentRepository) {}

  async execute(id: string): Promise<StudentPaymentRecord> {
    const payment = await this.payments.findById(id)
    if (!payment) {
      throw new NotFoundException('Payment not found')
    }
    return payment
  }
}
