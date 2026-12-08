import { NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import type { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'
import { GetTransferConfirmationProofUseCase } from './get-transfer-confirmation-proof.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

const RECORD: TransferConfirmationRecord = {
  id: 'trf-1',
  confirmationNumber: 'TRF-202612-0001',
  payerUserId: 'student-1',
  payerKind: 'STUDENT',
  payerName: 'Ahmad',
  payerCode: '241001',
  targetCashAccountId: 'bank-1',
  targetCashAccountName: 'BSI',
  targetBankName: 'BSI',
  targetAccountNumber: '712345',
  transferDate: NOW,
  amountCents: 200_000_00n,
  proofFileId: 'pf-1',
  proofFile: {
    id: 'pf-1',
    originalName: 'bukti.png',
    mimeType: 'image/png',
    sizeBytes: 1200,
    storageKey: 'finance/proofs/pf-1',
    uploadedBy: 'student-1',
    createdAt: NOW,
  },
  note: null,
  status: 'PENDING',
  rejectionReason: null,
  reviewedBy: null,
  reviewedAt: null,
  studentPaymentId: null,
  studentPaymentReceiptNumber: null,
  createdAt: NOW,
  updatedAt: NOW,
  items: [],
}

describe('GetTransferConfirmationProofUseCase', () => {
  it('returns 404 when scoped ownerUserId does not own the confirmation', async () => {
    const repo: ITransferConfirmationRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn().mockResolvedValue(RECORD),
      findByIdForPayer: vi.fn().mockResolvedValue(null),
      findByIdForUpdate: vi.fn(),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn(),
      markRejected: vi.fn(),
    }
    const storage = {
      getObject: vi.fn(),
    } as unknown as StorageService

    const useCase = new GetTransferConfirmationProofUseCase(repo, storage)
    await expect(
      useCase.execute({ id: 'trf-1', ownerUserId: 'student-2' }),
    ).rejects.toThrow(NotFoundException)
    expect(storage.getObject).not.toHaveBeenCalled()
  })

  it('streams proof for treasurer without owner scoping', async () => {
    const stream = Readable.from(Buffer.from('abc'))
    const repo: ITransferConfirmationRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn().mockResolvedValue(RECORD),
      findByIdForPayer: vi.fn(),
      findByIdForUpdate: vi.fn(),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn(),
      markRejected: vi.fn(),
    }
    const storage = {
      getObject: vi.fn().mockResolvedValue({
        stream,
        contentType: 'image/png',
        contentLength: 3,
      }),
    } as unknown as StorageService

    const useCase = new GetTransferConfirmationProofUseCase(repo, storage)
    const res = await useCase.execute({ id: 'trf-1' })

    expect(res.proofFile.id).toBe('pf-1')
    expect(res.stream).toBe(stream)
    expect(storage.getObject).toHaveBeenCalledWith('finance/proofs/pf-1')
  })
})
