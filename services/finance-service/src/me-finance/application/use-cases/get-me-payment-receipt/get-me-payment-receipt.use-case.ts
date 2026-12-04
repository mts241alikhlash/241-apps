import { Injectable, NotFoundException } from '@nestjs/common'
import {
  GetPaymentReceiptUseCase,
  type PaymentReceipt,
} from '../../../../payment/application/use-cases/get-payment-receipt/get-payment-receipt.use-case.js'

@Injectable()
export class GetMePaymentReceiptUseCase {
  constructor(private readonly getPaymentReceipt: GetPaymentReceiptUseCase) {}

  async execute(
    paymentId: string,
    payerUserId: string,
  ): Promise<PaymentReceipt> {
    const receipt = await this.getPaymentReceipt.execute(paymentId)
    if (receipt.payerUserId !== payerUserId) {
      throw new NotFoundException('Payment not found')
    }
    return receipt
  }
}
