import {
  BadRequestException,
  ConflictException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { RejectCashTransactionUseCase } from './reject-cash-transaction.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function pendingTx(
  status: CashTransactionRecord['status'] = 'PENDING_APPROVAL',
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
    description: 'Beli spidol',
    counterparty: null,
    proofFileId: null,
    proofFile: null,
    status,
    budgetWarningConfirmed: false,
    createdBy: 'maker-1',
    submittedAt: NOW,
    approvedBy: null,
    approvedAt: null,
    rejectionReason: null,
    voidReason: null,
    journalEntryId: null,
    createdAt: NOW,
    updatedAt: NOW,
  }
}

function createHarness(initial: CashTransactionRecord) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const ledger = {
    withTransaction: vi.fn((fn) => fn(tx)),
  } as unknown as ILedgerPort

  const cashTransactions = {
    findByIdForUpdate: vi.fn().mockResolvedValue(initial),
    reject: vi.fn((input) =>
      Promise.resolve({
        ...initial,
        status: 'REJECTED' as const,
        rejectionReason: input.rejectionReason,
      }),
    ),
  } as unknown as ICashTransactionRepository

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new RejectCashTransactionUseCase(
    ledger,
    cashTransactions,
    auditLog,
  )
  return { useCase, cashTransactions, auditLog }
}

describe('RejectCashTransactionUseCase', () => {
  it('rejects PENDING_APPROVAL transaction with trimmed reason and writes audit log', async () => {
    const { useCase, auditLog } = createHarness(pendingTx())

    const rejected = await useCase.execute({
      id: 'tx-1',
      rejectionReason: '  Nota tidak terbaca  ',
      actorId: ACTOR_ID,
    })

    expect(rejected.status).toBe('REJECTED')
    expect(rejected.rejectionReason).toBe('Nota tidak terbaca')
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.reject',
        resourceId: 'tx-1',
      }),
    )
  })

  it('rejects blank reason with 400 and non-pending status with 409', async () => {
    const emptyHarness = createHarness(pendingTx())
    await expect(
      emptyHarness.useCase.execute({
        id: 'tx-1',
        rejectionReason: '   ',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    const draftHarness = createHarness(pendingTx('DRAFT'))
    await expect(
      draftHarness.useCase.execute({
        id: 'tx-1',
        rejectionReason: 'Valid reason',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
  })

  it('still succeeds if audit log fails after commit', async () => {
    const { useCase, auditLog } = createHarness(pendingTx())
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity-service down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({
        id: 'tx-1',
        rejectionReason: 'Bukti buram',
        actorId: ACTOR_ID,
      })
      expect(result.status).toBe('REJECTED')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
