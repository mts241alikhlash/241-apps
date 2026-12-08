import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { StudentBillRecord } from '../../../../bill/domain/entities/bill.entity.js'
import type { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import type {
  CreateTransferConfirmationRepoInput,
  ITransferConfirmationRepository,
} from '../../../domain/repositories/transfer-confirmation.repository.js'
import { CreateMeTransferConfirmationUseCase } from './create-me-transfer-confirmation.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const PNG_BUFFER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const BANK_ACCOUNT: CashAccount = {
  id: 'bank-1',
  code: 'BANK_BSI',
  name: 'BSI Operasional',
  type: 'BANK',
  bankName: 'Bank Syariah Indonesia',
  accountNumber: '7123456789',
  accountHolder: 'MTs Persis 241',
  coaAccountId: 'coa-1102',
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CASH_ACCOUNT: CashAccount = {
  ...BANK_ACCOUNT,
  id: 'cash-1',
  code: 'KAS_TUNAI',
  name: 'Kas Tunai',
  type: 'CASH',
  bankName: null,
  accountNumber: null,
}

function makeBill(payerUserId = 'student-user-1'): StudentBillRecord {
  return {
    id: 'bill-1',
    billNumber: 'INV-202612-0001',
    payerUserId,
    payerKind: 'STUDENT',
    payerNameSnapshot: 'Ahmad Fauzi',
    payerCodeSnapshot: '241001',
    admissionApplicationId: null,
    studentId: 'stu-1',
    academicYearId: 'ay-1',
    semesterId: 'sem-1',
    periodYear: 2026,
    periodMonth: 12,
    issueDate: NOW,
    dueDate: null,
    isOpeningBalance: false,
    feePackageId: null,
    totalAmountCents: 300_000_00n,
    waivedAmountCents: 0n,
    writtenOffAmountCents: 0n,
    paidAmountCents: 50_000_00n,
    status: 'PARTIAL',
    maxInstallmentSemesters: null,
    note: null,
    voidReason: null,
    issueJournalEntryId: 'j-1',
    createdBy: 'admin-1',
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: 'item-1',
        billId: 'bill-1',
        payerUserId,
        feeTypeId: 'ft-1',
        fundId: 'fund-1',
        categoryId: 'cat-1',
        receivableCoaId: 'coa-1201',
        revenueCoaId: 'coa-4101',
        description: 'SPP Desember 2026',
        periodYear: 2026,
        periodMonth: 12,
        amountCents: 300_000_00n,
        waivedAmountCents: 0n,
        writtenOffAmountCents: 0n,
        paidAmountCents: 50_000_00n,
        isVoided: false,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    adjustments: [],
  }
}

function createHarness() {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn(),
    reverseJournal: vi.fn(),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn().mockResolvedValue('TRF-202612-0001'),
  }
  const cashAccounts: ICashAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue(BANK_ACCOUNT),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }
  const bills: IBillRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn().mockResolvedValue([makeBill()]),
    findByIdForUpdate: vi.fn(),
    findByIdsForUpdate: vi.fn(),
    acquireMonthlyLock: vi.fn(),
    findMonthlyBilledPayerUserIds: vi.fn(),
    createBill: vi.fn(),
    applyAdjustment: vi.fn(),
    applyPaidAmounts: vi.fn(),
    markVoided: vi.fn(),
  }
  const confirmations: ITransferConfirmationRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIdForPayer: vi.fn(),
    findByIdForUpdate: vi.fn(),
    createWithProofAndItems: vi.fn(
      (
        input: CreateTransferConfirmationRepoInput,
      ): Promise<TransferConfirmationRecord> =>
        Promise.resolve({
          id: input.id,
          confirmationNumber: input.confirmationNumber,
          payerUserId: input.payerUserId,
          payerKind: 'STUDENT',
          payerName: 'Ahmad Fauzi',
          payerCode: '241001',
          targetCashAccountId: input.targetCashAccountId,
          targetCashAccountName: BANK_ACCOUNT.name,
          targetBankName: BANK_ACCOUNT.bankName,
          targetAccountNumber: BANK_ACCOUNT.accountNumber,
          transferDate: input.transferDate,
          amountCents: input.amountCents,
          proofFileId: input.proofFile.id,
          proofFile: { ...input.proofFile, createdAt: NOW },
          note: input.note,
          status: 'PENDING',
          rejectionReason: null,
          reviewedBy: null,
          reviewedAt: null,
          studentPaymentId: null,
          studentPaymentReceiptNumber: null,
          createdAt: NOW,
          updatedAt: NOW,
          items: input.items.map((item) => ({
            ...item,
            confirmationId: input.id,
            billNumber: 'INV-202612-0001',
            billItemDescription: 'SPP Desember 2026',
            createdAt: NOW,
          })),
        }),
    ),
    markApproved: vi.fn(),
    markRejected: vi.fn(),
  }
  const storage = {
    uploadFile: vi.fn().mockResolvedValue(undefined),
    deleteObject: vi.fn().mockResolvedValue(undefined),
    getObject: vi.fn(),
  } as unknown as StorageService
  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }
  const useCase = new CreateMeTransferConfirmationUseCase(
    ledger,
    confirmations,
    bills,
    cashAccounts,
    storage,
    auditLog,
  )
  return {
    useCase,
    ledger,
    confirmations,
    bills,
    cashAccounts,
    storage,
    auditLog,
  }
}

describe('CreateMeTransferConfirmationUseCase', () => {
  it('uploads validated proof, generates TRF number, and creates PENDING confirmation', async () => {
    const { useCase, storage, confirmations, ledger } = createHarness()

    const created = await useCase.execute({
      payerUserId: 'student-user-1',
      targetCashAccountId: 'bank-1',
      transferDate: NOW,
      items: [
        {
          billId: 'bill-1',
          billItemId: 'item-1',
          amountCents: 250_000_00n,
        },
      ],
      note: 'Transfer via mobile banking',
      file: {
        buffer: PNG_BUFFER,
        size: PNG_BUFFER.length,
        originalName: 'bukti.png',
      },
    })

    expect(created.confirmationNumber).toBe('TRF-202612-0001')
    expect(created.status).toBe('PENDING')
    expect(created.amountCents).toBe(250_000_00n)
    expect(storage.uploadFile).toHaveBeenCalledTimes(1)
    expect(ledger.nextDocumentNumber).toHaveBeenCalledWith(
      expect.anything(),
      'TRF',
      NOW,
    )
    expect(confirmations.createWithProofAndItems).toHaveBeenCalledTimes(1)
  })

  it('rejects non-BANK cash accounts', async () => {
    const { useCase, cashAccounts, storage } = createHarness()
    vi.mocked(cashAccounts.findById).mockResolvedValueOnce(CASH_ACCOUNT)

    await expect(
      useCase.execute({
        payerUserId: 'student-user-1',
        targetCashAccountId: 'cash-1',
        transferDate: NOW,
        items: [
          { billId: 'bill-1', billItemId: 'item-1', amountCents: 100_000_00n },
        ],
        file: {
          buffer: PNG_BUFFER,
          size: PNG_BUFFER.length,
          originalName: 'bukti.png',
        },
      }),
    ).rejects.toThrow(BadRequestException)
    expect(storage.uploadFile).not.toHaveBeenCalled()
  })

  it('rejects bills owned by another user and cleans up nothing before upload', async () => {
    const { useCase, bills, storage } = createHarness()
    vi.mocked(bills.findByIds).mockResolvedValueOnce([makeBill('other-user')])

    await expect(
      useCase.execute({
        payerUserId: 'student-user-1',
        targetCashAccountId: 'bank-1',
        transferDate: NOW,
        items: [
          { billId: 'bill-1', billItemId: 'item-1', amountCents: 100_000_00n },
        ],
        file: {
          buffer: PNG_BUFFER,
          size: PNG_BUFFER.length,
          originalName: 'bukti.png',
        },
      }),
    ).rejects.toThrow(NotFoundException)
    expect(storage.uploadFile).not.toHaveBeenCalled()
  })

  it('deletes uploaded proof object if DB persistence throws', async () => {
    const { useCase, confirmations, storage } = createHarness()
    vi.mocked(confirmations.createWithProofAndItems).mockRejectedValueOnce(
      new Error('db failed'),
    )

    await expect(
      useCase.execute({
        payerUserId: 'student-user-1',
        targetCashAccountId: 'bank-1',
        transferDate: NOW,
        items: [
          { billId: 'bill-1', billItemId: 'item-1', amountCents: 100_000_00n },
        ],
        file: {
          buffer: PNG_BUFFER,
          size: PNG_BUFFER.length,
          originalName: 'bukti.png',
        },
      }),
    ).rejects.toThrow('db failed')
    expect(storage.deleteObject).toHaveBeenCalledTimes(1)
  })
})
