import { NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'
import { DownloadPaymentProofUseCase } from './download-payment-proof.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SAMPLE_PAYMENT: StudentPaymentRecord = {
  id: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: 'user-1',
  cashAccountId: 'cash-1',
  paymentMethod: 'CASH',
  totalAmountCents: 150_000_00n,
  proofFileId: 'proof-1',
  proofFile: {
    id: 'proof-1',
    originalName: 'bukti.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 8,
    storageKey: 'finance/proofs/proof-1',
    uploadedBy: 'actor-1',
    createdAt: NOW,
  },
  note: null,
  status: 'POSTED',
  voidReason: null,
  receivedBy: 'actor-1',
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
  allocations: [],
}

describe('DownloadPaymentProofUseCase', () => {
  it('returns stream when attached and throws 404 when payment or proof is missing', async () => {
    const payments = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(SAMPLE_PAYMENT)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ ...SAMPLE_PAYMENT, proofFile: null }),
    } as unknown as IPaymentRepository

    const stream = Readable.from(['%PDF-1.7'])
    const storage = {
      getObject: vi.fn().mockResolvedValue({
        stream,
        contentType: 'application/pdf',
        contentLength: 8,
      }),
    } as unknown as StorageService

    const useCase = new DownloadPaymentProofUseCase(payments, storage)

    const downloaded = await useCase.execute('pay-1')
    expect(downloaded.proofFile.originalName).toBe('bukti.pdf')
    expect(downloaded.stream).toBe(stream)

    await expect(useCase.execute('missing')).rejects.toThrow(NotFoundException)
    await expect(useCase.execute('pay-1')).rejects.toThrow(NotFoundException)
  })
})
