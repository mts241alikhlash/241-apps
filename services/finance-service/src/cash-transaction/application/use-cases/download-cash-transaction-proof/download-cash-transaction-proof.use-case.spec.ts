import { NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { DownloadCashTransactionProofUseCase } from './download-cash-transaction-proof.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

describe('DownloadCashTransactionProofUseCase', () => {
  it('streams stored proof metadata and object stream', async () => {
    const stream = Readable.from(['%PDF-1.7'])
    const tx: CashTransactionRecord = {
      id: 'tx-1',
      documentNumber: 'KM-202612-0001',
      direction: 'INFLOW',
      transactionDate: NOW,
      cashAccountId: 'cash-1',
      fundId: 'fund-1',
      categoryId: 'cat-1',
      amountCents: 50_000_00n,
      description: 'Infaq',
      counterparty: null,
      proofFileId: 'proof-1',
      proofFile: {
        id: 'proof-1',
        originalName: 'bukti.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 8,
        storageKey: 'finance/proofs/proof-1',
        uploadedBy: 'user-1',
        createdAt: NOW,
      },
      status: 'APPROVED',
      budgetWarningConfirmed: false,
      createdBy: 'user-1',
      submittedAt: null,
      approvedBy: 'user-1',
      approvedAt: NOW,
      rejectionReason: null,
      voidReason: null,
      journalEntryId: 'j-1',
      createdAt: NOW,
      updatedAt: NOW,
    }
    const repo = {
      findById: vi.fn().mockResolvedValue(tx),
    } as unknown as ICashTransactionRepository
    const storage = {
      getObject: vi.fn().mockResolvedValue({
        stream,
        contentType: 'application/pdf',
        contentLength: 8,
      }),
    } as unknown as StorageService

    const result = await new DownloadCashTransactionProofUseCase(
      repo,
      storage,
    ).execute('tx-1')

    expect(result.proofFile.originalName).toBe('bukti.pdf')
    expect(result.stream).toBe(stream)
    expect(result.contentLength).toBe(8)
  })

  it('throws 404 when transaction or proofFile is missing', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: 'tx-1',
        proofFile: null,
      }),
    } as unknown as ICashTransactionRepository
    const storage = {} as StorageService
    const useCase = new DownloadCashTransactionProofUseCase(repo, storage)

    await expect(useCase.execute('missing')).rejects.toThrow(NotFoundException)
    await expect(useCase.execute('tx-1')).rejects.toThrow(NotFoundException)
  })
})
