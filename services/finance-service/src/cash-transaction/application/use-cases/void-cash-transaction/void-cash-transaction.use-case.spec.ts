import {
  BadRequestException,
  ConflictException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { VoidCashTransactionUseCase } from './void-cash-transaction.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function approvedTx(
  overrides?: Partial<CashTransactionRecord>,
): CashTransactionRecord {
  return {
    id: 'tx-1',
    documentNumber: 'KM-202612-0001',
    direction: 'INFLOW',
    transactionDate: NOW,
    cashAccountId: 'cash-1',
    fundId: 'fund-1',
    categoryId: 'cat-1',
    amountCents: 400_000_00n,
    description: 'Infaq diterima',
    counterparty: null,
    proofFileId: null,
    proofFile: null,
    status: 'APPROVED',
    budgetWarningConfirmed: false,
    createdBy: ACTOR_ID,
    submittedAt: null,
    approvedBy: ACTOR_ID,
    approvedAt: NOW,
    rejectionReason: null,
    voidReason: null,
    journalEntryId: 'journal-1',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function createHarness(
  initial: CashTransactionRecord,
  activeDeposit: {
    depositNumber: string
    status: 'DRAFT' | 'SUBMITTED' | 'RECEIVED' | 'REJECTED'
  } | null = null,
) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const ledger = {
    withTransaction: vi.fn((fn) => fn(tx)),
    reverseJournal: vi.fn().mockResolvedValue({ id: 'rev-1' }),
  } as unknown as ILedgerPort

  const cashTransactions = {
    findByIdForUpdate: vi.fn().mockResolvedValue(initial),
    findActiveDepositForCashTransaction: vi
      .fn()
      .mockResolvedValue(activeDeposit),
    void: vi.fn((input) =>
      Promise.resolve({
        ...initial,
        status: 'VOIDED' as const,
        voidReason: input.voidReason,
      }),
    ),
  } as unknown as ICashTransactionRepository

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new VoidCashTransactionUseCase(
    ledger,
    cashTransactions,
    auditLog,
  )
  return { useCase, ledger, cashTransactions, auditLog, tx }
}

describe('VoidCashTransactionUseCase', () => {
  it('requires non-empty voidReason and reverses journal with checkBalances: true', async () => {
    const { useCase, ledger, auditLog, tx } = createHarness(approvedTx())

    const voided = await useCase.execute({
      id: 'tx-1',
      voidReason: '  Salah pos dana  ',
      reversalDate: NOW,
      actorId: ACTOR_ID,
    })

    expect(voided.status).toBe('VOIDED')
    expect(voided.voidReason).toBe('Salah pos dana')
    expect(ledger.reverseJournal).toHaveBeenCalledWith({
      journalEntryId: 'journal-1',
      reversedBy: ACTOR_ID,
      reversalDate: NOW,
      description: 'Salah pos dana',
      checkBalances: true,
      tx,
    })
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.void',
        resourceId: 'tx-1',
      }),
    )
  })

  it('rejects blank voidReason with 400 and non-APPROVED status with 409', async () => {
    const h1 = createHarness(approvedTx())
    await expect(
      h1.useCase.execute({ id: 'tx-1', voidReason: '  ', actorId: ACTOR_ID }),
    ).rejects.toThrow(BadRequestException)

    const h2 = createHarness(
      approvedTx({ status: 'DRAFT', journalEntryId: null }),
    )
    await expect(
      h2.useCase.execute({
        id: 'tx-1',
        voidReason: 'Batal',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
  })

  it('propagates 409 PERIOD_CLOSED and 409 INSUFFICIENT_BALANCE without voiding transaction', async () => {
    const h1 = createHarness(approvedTx())
    vi.mocked(h1.ledger.reverseJournal).mockRejectedValueOnce(
      new ApiConflictException('PERIOD_CLOSED', 'Period closed'),
    )
    await expect(
      h1.useCase.execute({
        id: 'tx-1',
        voidReason: 'Closed period void',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'PERIOD_CLOSED' })
    expect(h1.cashTransactions.void).not.toHaveBeenCalled()

    const h2 = createHarness(approvedTx())
    vi.mocked(h2.ledger.reverseJournal).mockRejectedValueOnce(
      new ApiConflictException('INSUFFICIENT_BALANCE', 'Negative post-void'),
    )
    await expect(
      h2.useCase.execute({
        id: 'tx-1',
        voidReason: 'Insufficient balance void',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })
    expect(h2.cashTransactions.void).not.toHaveBeenCalled()
  })

  it('still returns voided transaction when audit write fails after commit', async () => {
    const { useCase, auditLog } = createHarness(approvedTx())
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({
        id: 'tx-1',
        voidReason: 'Void during outage',
        actorId: ACTOR_ID,
      })
      expect(result.status).toBe('VOIDED')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('rejects voiding cash transaction attached to SUBMITTED or RECEIVED cashier deposit with 409', async () => {
    const submitted = createHarness(approvedTx(), {
      depositNumber: 'STR-202612-0001',
      status: 'SUBMITTED',
    })
    await expect(
      submitted.useCase.execute({
        id: 'tx-1',
        voidReason: 'Batal',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
    expect(submitted.ledger.reverseJournal).not.toHaveBeenCalled()

    const received = createHarness(approvedTx(), {
      depositNumber: 'STR-202612-0002',
      status: 'RECEIVED',
    })
    await expect(
      received.useCase.execute({
        id: 'tx-1',
        voidReason: 'Batal',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
    expect(received.ledger.reverseJournal).not.toHaveBeenCalled()

    const draft = createHarness(approvedTx(), {
      depositNumber: 'STR-202612-0003',
      status: 'DRAFT',
    })
    const voided = await draft.useCase.execute({
      id: 'tx-1',
      voidReason: 'Masih draft',
      actorId: ACTOR_ID,
    })
    expect(voided.status).toBe('VOIDED')
  })
})
