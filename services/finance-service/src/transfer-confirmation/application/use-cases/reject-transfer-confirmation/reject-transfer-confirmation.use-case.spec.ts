import { BadRequestException, ConflictException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import type { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'
import { RejectTransferConfirmationUseCase } from './reject-transfer-confirmation.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

function makeRecord(
  status: TransferConfirmationRecord['status'] = 'PENDING',
): TransferConfirmationRecord {
  return {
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
    amountCents: 250_000_00n,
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
    status,
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    studentPaymentId: null,
    studentPaymentReceiptNumber: null,
    createdAt: NOW,
    updatedAt: NOW,
    items: [],
  }
}

describe('RejectTransferConfirmationUseCase', () => {
  it('requires non-empty rejectionReason', async () => {
    const ledger = { withTransaction: vi.fn() } as unknown as ILedgerPort
    const repo = {} as ITransferConfirmationRepository
    const auditLog: IAuditLogPort = { create: vi.fn() }
    const useCase = new RejectTransferConfirmationUseCase(
      ledger,
      repo,
      auditLog,
    )

    await expect(
      useCase.execute({
        id: 'trf-1',
        rejectionReason: '   ',
        actorId: 'treasurer-1',
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects PENDING confirmation with reason and blocks non-PENDING with 409', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger: ILedgerPort = {
      withTransaction: vi.fn((fn) => fn(tx)),
      postJournal: vi.fn(),
      reverseJournal: vi.fn(),
      assertOpenPeriod: vi.fn(),
      getBalancesSnapshot: vi.fn(),
      nextDocumentNumber: vi.fn(),
    }
    const repo: ITransferConfirmationRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
      findByIdForPayer: vi.fn(),
      findByIdForUpdate: vi
        .fn()
        .mockResolvedValueOnce(makeRecord('PENDING'))
        .mockResolvedValueOnce(makeRecord('APPROVED')),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn(),
      markRejected: vi.fn().mockResolvedValue({
        ...makeRecord('REJECTED'),
        rejectionReason: 'Mutasi tidak ditemukan',
        reviewedBy: 'treasurer-1',
        reviewedAt: NOW,
      }),
    }
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new RejectTransferConfirmationUseCase(
      ledger,
      repo,
      auditLog,
    )

    const rejected = await useCase.execute({
      id: 'trf-1',
      rejectionReason: ' Mutasi tidak ditemukan ',
      actorId: 'treasurer-1',
    })
    expect(rejected.status).toBe('REJECTED')
    expect(repo.markRejected).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'trf-1',
        rejectionReason: 'Mutasi tidak ditemukan',
        reviewedBy: 'treasurer-1',
      }),
      tx,
    )

    await expect(
      useCase.execute({
        id: 'trf-1',
        rejectionReason: 'Double reject',
        actorId: 'treasurer-1',
      }),
    ).rejects.toThrow(ConflictException)
  })
})
