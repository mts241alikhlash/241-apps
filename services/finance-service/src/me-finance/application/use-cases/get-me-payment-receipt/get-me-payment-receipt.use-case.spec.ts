import { NotFoundException } from '@nestjs/common'
import type {
  GetPaymentReceiptUseCase,
  PaymentReceipt,
} from '../../../../payment/application/use-cases/get-payment-receipt/get-payment-receipt.use-case.js'
import { GetMePaymentReceiptUseCase } from './get-me-payment-receipt.use-case.js'

const STUDENT_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const STUDENT_B = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const RECEIPT_FOR_A: PaymentReceipt = {
  school: {
    name: 'MTs Persis 241 Al-Ikhlash',
    email: null,
    phone: null,
    nsm: null,
    npsn: null,
    address: null,
  },
  paymentId: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: STUDENT_A,
  payerKind: 'STUDENT',
  payerName: 'Santri A',
  payerCode: '241001',
  cashAccountId: 'ca-1',
  cashAccountName: 'Kas Tunai',
  paymentMethod: 'CASH',
  totalAmountCents: 150_000_00n,
  remainingAmountCents: 0n,
  status: 'POSTED',
  note: null,
  voidReason: null,
  receivedBy: 'staff-1',
  journalEntryId: 'j-1',
  createdAt: NOW,
  items: [],
  bills: [],
}

describe('GetMePaymentReceiptUseCase', () => {
  it('delegates ownership check (id, payerUserId) to GetPaymentReceiptUseCase and returns receipt', async () => {
    const execute = vi.fn().mockResolvedValue(RECEIPT_FOR_A)
    const getReceipt = { execute } as unknown as GetPaymentReceiptUseCase

    const useCase = new GetMePaymentReceiptUseCase(getReceipt)
    const result = await useCase.execute('pay-1', STUDENT_A)

    expect(execute).toHaveBeenCalledWith('pay-1', STUDENT_A)
    expect(result).toBe(RECEIPT_FOR_A)
  })

  it('propagates 404 NotFoundException when another student requests the receipt (no existence leak)', async () => {
    const execute = vi
      .fn()
      .mockRejectedValue(new NotFoundException('Payment not found'))
    const getReceipt = { execute } as unknown as GetPaymentReceiptUseCase

    const useCase = new GetMePaymentReceiptUseCase(getReceipt)

    await expect(useCase.execute('pay-1', STUDENT_B)).rejects.toThrow(
      NotFoundException,
    )
    expect(execute).toHaveBeenCalledWith('pay-1', STUDENT_B)
  })
})
