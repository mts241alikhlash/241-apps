import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CreatePaymentUseCase } from '../../../../payment/application/use-cases/create-payment/create-payment.use-case.js'
import type { StudentPaymentRecord } from '../../../../payment/domain/entities/payment.entity.js'
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import type { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'
import { ApproveTransferConfirmationUseCase } from './approve-transfer-confirmation.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

const ACTIVE_BANK: CashAccount = {
  id: 'bank-1',
  code: 'BANK_BSI',
  name: 'BSI',
  type: 'BANK',
  bankName: 'BSI',
  accountNumber: '712345',
  accountHolder: 'MTs Persis 241',
  coaAccountId: 'coa-1102',
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function makeCashAccountRepo(
  account: CashAccount | null = ACTIVE_BANK,
): ICashAccountRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue(account),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }
}

function makeConfirmation(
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
    note: 'Transfer SPP',
    status,
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    studentPaymentId: null,
    studentPaymentReceiptNumber: null,
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: 'tci-1',
        confirmationId: 'trf-1',
        billId: 'bill-1',
        billNumber: 'INV-202612-0001',
        billItemId: 'item-1',
        billItemDescription: 'SPP Desember 2026',
        amountCents: 250_000_00n,
        createdAt: NOW,
      },
    ],
  }
}

const CREATED_PAYMENT: StudentPaymentRecord = {
  id: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: 'student-1',
  cashAccountId: 'bank-1',
  paymentMethod: 'TRANSFER',
  totalAmountCents: 250_000_00n,
  proofFileId: 'pf-1',
  proofFile: null,
  note: 'Transfer SPP',
  status: 'POSTED',
  voidReason: null,
  receivedBy: 'treasurer-1',
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
  allocations: [],
}

describe('ApproveTransferConfirmationUseCase', () => {
  it('locks row FOR UPDATE, delegates to CreatePaymentUseCase.executeInTransaction, and links payment', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger: ILedgerPort = {
      withTransaction: vi.fn((fn) => fn(tx)),
      postJournal: vi.fn(),
      reverseJournal: vi.fn(),
      assertOpenPeriod: vi.fn(),
      getBalancesSnapshot: vi.fn(),
      nextDocumentNumber: vi.fn(),
    }
    const confirmations: ITransferConfirmationRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
      findByIdForPayer: vi.fn(),
      findByIdForUpdate: vi.fn().mockResolvedValue(makeConfirmation('PENDING')),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn().mockResolvedValue({
        ...makeConfirmation('APPROVED'),
        studentPaymentId: 'pay-1',
        studentPaymentReceiptNumber: 'KWT-202612-0001',
        reviewedBy: 'treasurer-1',
        reviewedAt: NOW,
      }),
      markRejected: vi.fn(),
    }
    const createPayment = {
      executeInTransaction: vi.fn().mockResolvedValue(CREATED_PAYMENT),
    } as unknown as CreatePaymentUseCase
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new ApproveTransferConfirmationUseCase(
      ledger,
      confirmations,
      makeCashAccountRepo(),
      createPayment,
      auditLog,
    )

    const result = await useCase.execute({
      id: 'trf-1',
      actorId: 'treasurer-1',
    })

    expect(confirmations.findByIdForUpdate).toHaveBeenCalledWith('trf-1', tx)
    expect(createPayment.executeInTransaction).toHaveBeenCalledWith(
      {
        payerUserId: 'student-1',
        paymentDate: NOW,
        cashAccountId: 'bank-1',
        paymentMethod: 'TRANSFER',
        allocations: [
          {
            billId: 'bill-1',
            billItemId: 'item-1',
            amountCents: 250_000_00n,
          },
        ],
        proofFileId: 'pf-1',
        note: 'Transfer SPP',
        actorId: 'treasurer-1',
      },
      tx,
    )
    expect(confirmations.markApproved).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'trf-1',
        studentPaymentId: 'pay-1',
        reviewedBy: 'treasurer-1',
      }),
      tx,
    )
    expect(result.status).toBe('APPROVED')
    expect(result.studentPaymentId).toBe('pay-1')
  })

  it('throws 409 Conflict when confirmation is already APPROVED or REJECTED', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger: ILedgerPort = {
      withTransaction: vi.fn((fn) => fn(tx)),
      postJournal: vi.fn(),
      reverseJournal: vi.fn(),
      assertOpenPeriod: vi.fn(),
      getBalancesSnapshot: vi.fn(),
      nextDocumentNumber: vi.fn(),
    }
    const confirmations: ITransferConfirmationRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
      findByIdForPayer: vi.fn(),
      findByIdForUpdate: vi
        .fn()
        .mockResolvedValue(makeConfirmation('APPROVED')),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn(),
      markRejected: vi.fn(),
    }
    const createPayment = {
      executeInTransaction: vi.fn(),
    } as unknown as CreatePaymentUseCase
    const auditLog: IAuditLogPort = {
      create: vi.fn(),
    }

    const useCase = new ApproveTransferConfirmationUseCase(
      ledger,
      confirmations,
      makeCashAccountRepo(),
      createPayment,
      auditLog,
    )

    await expect(
      useCase.execute({ id: 'trf-1', actorId: 'treasurer-1' }),
    ).rejects.toThrow(ConflictException)
    expect(createPayment.executeInTransaction).not.toHaveBeenCalled()
  })

  it('throws 404 when confirmation does not exist', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger: ILedgerPort = {
      withTransaction: vi.fn((fn) => fn(tx)),
      postJournal: vi.fn(),
      reverseJournal: vi.fn(),
      assertOpenPeriod: vi.fn(),
      getBalancesSnapshot: vi.fn(),
      nextDocumentNumber: vi.fn(),
    }
    const confirmations: ITransferConfirmationRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
      findByIdForPayer: vi.fn(),
      findByIdForUpdate: vi.fn().mockResolvedValue(null),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn(),
      markRejected: vi.fn(),
    }
    const createPayment = {
      executeInTransaction: vi.fn(),
    } as unknown as CreatePaymentUseCase
    const auditLog: IAuditLogPort = { create: vi.fn() }

    const useCase = new ApproveTransferConfirmationUseCase(
      ledger,
      confirmations,
      makeCashAccountRepo(),
      createPayment,
      auditLog,
    )

    await expect(
      useCase.execute({ id: 'trf-missing', actorId: 'treasurer-1' }),
    ).rejects.toThrow(NotFoundException)
  })

  it('rejects approving into a non-BANK cash account with 400', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger: ILedgerPort = {
      withTransaction: vi.fn((fn) => fn(tx)),
      postJournal: vi.fn(),
      reverseJournal: vi.fn(),
      assertOpenPeriod: vi.fn(),
      getBalancesSnapshot: vi.fn(),
      nextDocumentNumber: vi.fn(),
    }
    const confirmations: ITransferConfirmationRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn(),
      findByIdForPayer: vi.fn(),
      findByIdForUpdate: vi.fn().mockResolvedValue(makeConfirmation('PENDING')),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn(),
      markRejected: vi.fn(),
    }
    const createPayment = {
      executeInTransaction: vi.fn(),
    } as unknown as CreatePaymentUseCase
    const auditLog: IAuditLogPort = { create: vi.fn() }

    const useCase = new ApproveTransferConfirmationUseCase(
      ledger,
      confirmations,
      makeCashAccountRepo({ ...ACTIVE_BANK, id: 'cash-1', type: 'CASH' }),
      createPayment,
      auditLog,
    )

    await expect(
      useCase.execute({
        id: 'trf-1',
        cashAccountId: 'cash-1',
        actorId: 'treasurer-1',
      }),
    ).rejects.toThrow(BadRequestException)
    expect(createPayment.executeInTransaction).not.toHaveBeenCalled()
  })
})
