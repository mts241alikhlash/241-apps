import { ConflictException, NotFoundException } from '@nestjs/common'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { UploadCashTransactionProofUseCase } from './upload-cash-transaction-proof.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function sampleTx(
  overrides?: Partial<CashTransactionRecord>,
): CashTransactionRecord {
  return {
    id: 'tx-1',
    documentNumber: 'KK-202612-0001',
    direction: 'OUTFLOW',
    transactionDate: NOW,
    cashAccountId: 'cash-1',
    fundId: 'fund-1',
    categoryId: 'cat-1',
    amountCents: 100_000_00n,
    description: 'Beli kertas',
    counterparty: null,
    proofFileId: null,
    proofFile: null,
    status: 'DRAFT',
    budgetWarningConfirmed: false,
    createdBy: ACTOR_ID,
    submittedAt: null,
    approvedBy: null,
    approvedAt: null,
    rejectionReason: null,
    voidReason: null,
    journalEntryId: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function createHarness(initial: CashTransactionRecord | null) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const ledger = {
    withTransaction: vi.fn((fn) => fn(tx)),
  } as unknown as ILedgerPort

  const cashTransactions = {
    findById: vi.fn().mockResolvedValue(initial),
    findByIdForUpdate: vi.fn().mockResolvedValue(initial),
    attachProofFile: vi.fn((input) =>
      Promise.resolve({
        transaction: {
          ...(initial ?? sampleTx()),
          proofFileId: input.proofFile.id,
          proofFile: {
            ...input.proofFile,
            createdAt: NOW,
          },
        },
        replacedStorageKey: initial?.proofFile?.storageKey ?? null,
      }),
    ),
  } as unknown as ICashTransactionRepository

  const storage = {
    uploadFile: vi.fn((_buf, key: string) => Promise.resolve(key)),
    deleteObject: vi.fn().mockResolvedValue(undefined),
  } as unknown as StorageService

  const useCase = new UploadCashTransactionProofUseCase(
    ledger,
    cashTransactions,
    storage,
  )
  return { useCase, cashTransactions, storage }
}

describe('UploadCashTransactionProofUseCase', () => {
  it('rejects .exe disguised as .pdf before touching S3', async () => {
    const { useCase, storage } = createHarness(sampleTx())
    const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00])

    await expect(
      useCase.execute({
        id: 'tx-1',
        actorId: ACTOR_ID,
        file: {
          buffer: exe,
          size: exe.length,
          originalName: 'fake.pdf',
        },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_PROOF_FILE' })

    expect(storage.uploadFile).not.toHaveBeenCalled()
  })

  it('rejects VOIDED transaction with 409 and missing transaction with 404', async () => {
    const hVoid = createHarness(sampleTx({ status: 'VOIDED' }))
    await expect(
      hVoid.useCase.execute({
        id: 'tx-1',
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from('%PDF-1.7'),
          size: 8,
          originalName: 'ok.pdf',
        },
      }),
    ).rejects.toThrow(ConflictException)
    expect(hVoid.storage.uploadFile).not.toHaveBeenCalled()

    const hMissing = createHarness(null)
    await expect(
      hMissing.useCase.execute({
        id: 'tx-missing',
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from('%PDF-1.7'),
          size: 8,
          originalName: 'ok.pdf',
        },
      }),
    ).rejects.toThrow(NotFoundException)
  })

  it('uploads valid PDF/JPG/PNG, links proofFile, and deletes replaced S3 object after commit', async () => {
    const existingProof = {
      id: 'old-proof-1',
      originalName: 'old.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 4,
      storageKey: 'finance/proofs/old-proof-1',
      uploadedBy: ACTOR_ID,
      createdAt: NOW,
    }
    const { useCase, storage } = createHarness(
      sampleTx({
        status: 'APPROVED',
        proofFileId: existingProof.id,
        proofFile: existingProof,
      }),
    )

    const updated = await useCase.execute({
      id: 'tx-1',
      actorId: ACTOR_ID,
      file: {
        buffer: Buffer.from('%PDF-1.7'),
        size: 8,
        originalName: 'nota.pdf',
      },
    })

    expect(updated.proofFile?.mimeType).toBe('application/pdf')
    expect(storage.uploadFile).toHaveBeenCalledWith(
      expect.any(Buffer),
      expect.stringMatching(/^finance\/proofs\//),
      'application/pdf',
    )
    expect(storage.deleteObject).toHaveBeenCalledWith(
      'finance/proofs/old-proof-1',
    )
  })

  it('cleans up newly uploaded S3 object if DB attachment fails', async () => {
    const { useCase, cashTransactions, storage } = createHarness(sampleTx())
    vi.mocked(cashTransactions.attachProofFile).mockRejectedValueOnce(
      new Error('db write failure'),
    )

    await expect(
      useCase.execute({
        id: 'tx-1',
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]),
          size: 6,
          originalName: 'nota.png',
        },
      }),
    ).rejects.toThrow('db write failure')

    expect(storage.deleteObject).toHaveBeenCalledWith(
      expect.stringMatching(/^finance\/proofs\//),
    )
  })
})
