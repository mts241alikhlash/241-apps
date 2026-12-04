import { NotFoundException } from '@nestjs/common'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import type { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'
import { UploadPaymentProofUseCase } from './upload-payment-proof.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function samplePayment(
  overrides?: Partial<StudentPaymentRecord>,
): StudentPaymentRecord {
  return {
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
    receivedBy: ACTOR_ID,
    journalEntryId: 'j-1',
    createdAt: NOW,
    updatedAt: NOW,
    allocations: [],
    ...overrides,
  }
}

function createHarness(initial: StudentPaymentRecord | null) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const ledger = {
    withTransaction: vi.fn((fn) => fn(tx)),
  } as unknown as ILedgerPort

  const payments = {
    findById: vi.fn().mockResolvedValue(initial),
    findByIdForUpdate: vi.fn().mockResolvedValue(initial),
    attachProofFile: vi.fn((input) =>
      Promise.resolve({
        payment: {
          ...(initial ?? samplePayment()),
          proofFileId: input.proofFile.id,
          proofFile: {
            ...input.proofFile,
            createdAt: NOW,
          },
        },
        replacedStorageKey: initial?.proofFile?.storageKey ?? null,
      }),
    ),
  } as unknown as IPaymentRepository

  const storage = {
    uploadFile: vi.fn((_buf, key: string) => Promise.resolve(key)),
    deleteObject: vi.fn().mockResolvedValue(undefined),
  } as unknown as StorageService

  const useCase = new UploadPaymentProofUseCase(ledger, payments, storage)
  return { useCase, payments, storage }
}

describe('UploadPaymentProofUseCase', () => {
  it('rejects .exe disguised as .pdf before touching S3', async () => {
    const { useCase, storage } = createHarness(samplePayment())
    const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00])

    await expect(
      useCase.execute({
        id: 'pay-1',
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

  it('rejects VOIDED payment with 409 PAYMENT_ALREADY_VOIDED and missing payment with 404', async () => {
    const hVoid = createHarness(samplePayment({ status: 'VOIDED' }))
    await expect(
      hVoid.useCase.execute({
        id: 'pay-1',
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from('%PDF-1.7'),
          size: 8,
          originalName: 'ok.pdf',
        },
      }),
    ).rejects.toMatchObject({ code: 'PAYMENT_ALREADY_VOIDED' })
    expect(hVoid.storage.uploadFile).not.toHaveBeenCalled()

    const hMissing = createHarness(null)
    await expect(
      hMissing.useCase.execute({
        id: 'missing',
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from('%PDF-1.7'),
          size: 8,
          originalName: 'ok.pdf',
        },
      }),
    ).rejects.toThrow(NotFoundException)
  })

  it('uploads valid file, attaches to payment, deletes replaced object post-commit, and cleans up on DB error', async () => {
    const oldProof = {
      id: 'old-proof-1',
      originalName: 'old.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 4,
      storageKey: 'finance/proofs/old-proof-1',
      uploadedBy: ACTOR_ID,
      createdAt: NOW,
    }
    const { useCase, storage } = createHarness(
      samplePayment({
        proofFileId: oldProof.id,
        proofFile: oldProof,
      }),
    )

    const updated = await useCase.execute({
      id: 'pay-1',
      actorId: ACTOR_ID,
      file: {
        buffer: Buffer.from('%PDF-1.7'),
        size: 8,
        originalName: 'bukti.pdf',
      },
    })
    expect(updated.proofFile?.mimeType).toBe('application/pdf')
    expect(storage.deleteObject).toHaveBeenCalledWith(
      'finance/proofs/old-proof-1',
    )

    const failing = createHarness(samplePayment())
    vi.mocked(failing.payments.attachProofFile).mockRejectedValueOnce(
      new Error('db failure'),
    )
    await expect(
      failing.useCase.execute({
        id: 'pay-1',
        actorId: ACTOR_ID,
        file: {
          buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]),
          size: 6,
          originalName: 'bukti.png',
        },
      }),
    ).rejects.toThrow('db failure')
    expect(failing.storage.deleteObject).toHaveBeenCalledWith(
      expect.stringMatching(/^finance\/proofs\//),
    )
  })
})
