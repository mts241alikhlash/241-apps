import { StreamableFile } from '@nestjs/common'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { DownloadCashTransactionProofUseCase } from '../../application/use-cases/download-cash-transaction-proof/download-cash-transaction-proof.use-case.js'
import type { UploadCashTransactionProofUseCase } from '../../application/use-cases/upload-cash-transaction-proof/upload-cash-transaction-proof.use-case.js'
import type { CashTransactionRecord } from '../../domain/entities/cash-transaction.entity.js'
import { CashTransactionProofController } from './cash-transaction-proof.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'bendahara',
  sessionId: 'session-1',
  roles: ['TREASURER'],
}

const SAMPLE_TX: CashTransactionRecord = {
  id: 'tx-1',
  documentNumber: 'KM-202612-0001',
  direction: 'INFLOW',
  transactionDate: new Date('2026-12-04T00:00:00.000Z'),
  cashAccountId: 'cash-1',
  fundId: 'fund-1',
  categoryId: 'cat-1',
  amountCents: 125_000_00n,
  description: 'Infaq',
  counterparty: null,
  proofFileId: 'proof-1',
  proofFile: {
    id: 'proof-1',
    originalName: 'kuitansi.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 8,
    storageKey: 'finance/proofs/proof-1',
    uploadedBy: ACTOR.id,
    createdAt: new Date('2026-12-04T03:00:00.000Z'),
  },
  status: 'APPROVED',
  budgetWarningConfirmed: false,
  createdBy: ACTOR.id,
  submittedAt: null,
  approvedBy: ACTOR.id,
  approvedAt: new Date('2026-12-04T03:00:00.000Z'),
  rejectionReason: null,
  voidReason: null,
  journalEntryId: 'j-1',
  createdAt: new Date('2026-12-04T03:00:00.000Z'),
  updatedAt: new Date('2026-12-04T03:00:00.000Z'),
}

describe('CashTransactionProofController', () => {
  it('uploads proof file and streams proof download with attachment/nosniff/no-store headers', async () => {
    const uploadExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const stream = Readable.from(['%PDF-1.7'])
    const downloadExecute = vi.fn().mockResolvedValue({
      proofFile: SAMPLE_TX.proofFile,
      stream,
      contentType: 'application/pdf',
      contentLength: 8,
    })

    const controller = new CashTransactionProofController(
      {
        execute: uploadExecute,
      } as unknown as UploadCashTransactionProofUseCase,
      {
        execute: downloadExecute,
      } as unknown as DownloadCashTransactionProofUseCase,
    )

    const uploaded = await controller.uploadProof(ACTOR, 'tx-1', {
      buffer: Buffer.from('%PDF-1.7'),
      size: 8,
      originalname: 'kuitansi.pdf',
    } as Express.Multer.File)
    expect(uploaded.proofFile?.originalName).toBe('kuitansi.pdf')

    const setHeaderSpy = vi.fn()
    const res = { set: setHeaderSpy } as unknown as Response
    const file = await controller.downloadProof('tx-1', res)
    expect(file).toBeInstanceOf(StreamableFile)
    expect(setHeaderSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        'Content-Type': 'application/pdf',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
        'Content-Disposition': expect.stringContaining('attachment;'),
      }),
    )
  })
})
