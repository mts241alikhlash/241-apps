import { NotFoundException } from '@nestjs/common'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'
import { GetPaymentUseCase } from './get-payment.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SAMPLE_PAYMENT: StudentPaymentRecord = {
  id: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: 'user-1',
  cashAccountId: 'cash-1',
  paymentMethod: 'CASH',
  totalAmountCents: 150_000_00n,
  proofFileId: null,
  proofFile: null,
  note: null,
  status: 'POSTED',
  voidReason: null,
  receivedBy: 'actor-1',
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
  allocations: [],
}

describe('GetPaymentUseCase', () => {
  it('returns payment when found and throws 404 when missing', async () => {
    const findById = vi
      .fn()
      .mockResolvedValueOnce(SAMPLE_PAYMENT)
      .mockResolvedValueOnce(null)
    const useCase = new GetPaymentUseCase({
      findById,
    } as unknown as IPaymentRepository)

    await expect(useCase.execute('pay-1')).resolves.toEqual(SAMPLE_PAYMENT)
    await expect(useCase.execute('missing')).rejects.toThrow(NotFoundException)
  })
})
