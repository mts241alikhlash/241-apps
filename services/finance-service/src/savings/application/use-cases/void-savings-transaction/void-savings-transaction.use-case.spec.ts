import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  ILedgerPort,
  LedgerTx,
  ReverseJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../../../domain/entities/savings.entity.js'
import type { ISavingsRepository } from '../../../domain/repositories/savings.repository.js'
import { VoidSavingsTransactionUseCase } from './void-savings-transaction.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function makeAccount(
  overrides?: Partial<StudentSavingsAccountRecord>,
): StudentSavingsAccountRecord {
  return {
    id: 'sav-acc-1',
    userId: 'user-1',
    currentBalanceCents: 100_000_00n,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function makeTx(
  overrides?: Partial<StudentSavingsTransactionRecord>,
): StudentSavingsTransactionRecord {
  return {
    id: 'tx-1',
    slipNumber: 'TAB-202612-0001',
    savingsAccountId: 'sav-acc-1',
    transactionDate: NOW,
    type: 'DEPOSIT',
    cashAccountId: 'cash-1',
    amountCents: 100_000_00n,
    balanceAfterCents: 100_000_00n,
    note: null,
    status: 'POSTED',
    voidReason: null,
    processedBy: ACTOR_ID,
    journalEntryId: 'j-1',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function createHarness(options?: {
  account?: StudentSavingsAccountRecord | null
  txRecord?: StudentSavingsTransactionRecord | null
  activeDeposit?: {
    depositNumber: string
    status: 'DRAFT' | 'SUBMITTED' | 'RECEIVED' | 'REJECTED'
  } | null
}) {
  const callOrder: string[] = []
  const reversedInputs: ReverseJournalInput[] = []
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx

  const account =
    options?.account === undefined ? makeAccount() : options.account
  const txRecord = options?.txRecord === undefined ? makeTx() : options.txRecord

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn(),
    reverseJournal: vi.fn((input: ReverseJournalInput) => {
      callOrder.push('reverseJournal')
      reversedInputs.push(input)
      return Promise.resolve({
        id: 'j-rev-1',
        entryNumber: 'JU-202612-0001',
        entryDate: NOW,
        description: input.description ?? 'Reversal',
        sourceType: 'REVERSAL' as const,
        sourceId: 'tx-1',
        sourceRef: null,
        status: 'POSTED' as const,
        reversesEntryId: input.journalEntryId,
        reversedByEntryId: null,
        createdBy: input.reversedBy,
        createdAt: NOW,
        lines: [],
      })
    }),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
  }

  const savings: ISavingsRepository = {
    findPaginatedAccounts: vi.fn(),
    sumTotalLiability: vi.fn(),
    findAccountByUserId: vi.fn(),
    findOrCreateAccountForUpdate: vi.fn(),
    findAccountByUserIdForUpdate: vi.fn(),
    findAccountByTransactionIdForUpdate: vi.fn(() => {
      callOrder.push('findAccountByTransactionIdForUpdate')
      return Promise.resolve(account)
    }),
    findTransactionById: vi.fn(() => {
      callOrder.push('findTransactionById')
      return Promise.resolve(txRecord)
    }),
    findPaginatedTransactions: vi.fn(),
    recordTransactionAndRecalculate: vi.fn(),
    markVoidedAndRecalculate: vi.fn((input) => {
      callOrder.push('markVoidedAndRecalculate')
      return Promise.resolve({
        ...(txRecord ?? makeTx()),
        status: 'VOIDED' as const,
        voidReason: input.voidReason,
      })
    }),
    findActiveDepositForSavingsTransaction: vi
      .fn()
      .mockResolvedValue(options?.activeDeposit ?? null),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new VoidSavingsTransactionUseCase(ledger, savings, auditLog)

  return { useCase, callOrder, reversedInputs, ledger, savings, auditLog }
}

describe('VoidSavingsTransactionUseCase', () => {
  it('locks StudentSavingsAccount BEFORE reverseJournal, passes checkBalances: true for DEPOSIT/OPENING_BALANCE, voids & recalculates, and audits', async () => {
    const { useCase, callOrder, reversedInputs, auditLog } = createHarness()

    const result = await useCase.execute({
      id: 'tx-1',
      voidReason: '  Salah nominal  ',
      reversalDate: NOW,
      actorId: ACTOR_ID,
    })

    expect(result.status).toBe('VOIDED')
    expect(result.voidReason).toBe('Salah nominal')
    expect(callOrder).toEqual([
      'findAccountByTransactionIdForUpdate',
      'findTransactionById',
      'reverseJournal',
      'markVoidedAndRecalculate',
    ])
    expect(reversedInputs[0]).toMatchObject({
      journalEntryId: 'j-1',
      reversedBy: ACTOR_ID,
      reversalDate: NOW,
      description: 'Salah nominal',
      checkBalances: true,
    })
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-savings.void',
        resource: 'finance-savings',
      }),
    )
  })

  it('passes checkBalances: false when voiding WITHDRAWAL', async () => {
    const { useCase, reversedInputs } = createHarness({
      account: makeAccount({ currentBalanceCents: 30_000_00n }),
      txRecord: makeTx({ type: 'WITHDRAWAL', amountCents: 70_000_00n }),
    })

    await useCase.execute({
      id: 'tx-1',
      voidReason: 'Salah tarik',
      actorId: ACTOR_ID,
    })

    expect(reversedInputs[0]?.checkBalances).toBe(false)
  })

  it('rejects voiding DEPOSIT when balance would go negative with 409 INSUFFICIENT_SAVINGS_BALANCE without reversing journal', async () => {
    const { useCase, ledger, savings, auditLog } = createHarness({
      account: makeAccount({ currentBalanceCents: 30_000_00n }),
      txRecord: makeTx({ type: 'DEPOSIT', amountCents: 100_000_00n }),
    })

    await expect(
      useCase.execute({
        id: 'tx-1',
        voidReason: 'Invalid void',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_SAVINGS_BALANCE' })

    expect(ledger.reverseJournal).not.toHaveBeenCalled()
    expect(savings.markVoidedAndRecalculate).not.toHaveBeenCalled()
    expect(auditLog.create).not.toHaveBeenCalled()
  })

  it('rejects blank voidReason (400), missing tx (404), and already VOIDED (409 SAVINGS_TX_ALREADY_VOIDED)', async () => {
    const blank = createHarness()
    await expect(
      blank.useCase.execute({
        id: 'tx-1',
        voidReason: '   ',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)
    expect(blank.ledger.withTransaction).not.toHaveBeenCalled()

    const missing = createHarness({ account: null, txRecord: null })
    await expect(
      missing.useCase.execute({
        id: 'tx-1',
        voidReason: 'Missing',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    const alreadyVoided = createHarness({
      txRecord: makeTx({ status: 'VOIDED' }),
    })
    await expect(
      alreadyVoided.useCase.execute({
        id: 'tx-1',
        voidReason: 'Twice',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'SAVINGS_TX_ALREADY_VOIDED' })
  })

  it('rejects voiding savings transaction attached to SUBMITTED or RECEIVED cashier deposit with 409', async () => {
    const submitted = createHarness({
      activeDeposit: { depositNumber: 'STR-202612-0001', status: 'SUBMITTED' },
    })
    await expect(
      submitted.useCase.execute({
        id: 'tx-1',
        voidReason: 'Salah setor',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
    expect(submitted.ledger.reverseJournal).not.toHaveBeenCalled()

    const received = createHarness({
      activeDeposit: { depositNumber: 'STR-202612-0002', status: 'RECEIVED' },
    })
    await expect(
      received.useCase.execute({
        id: 'tx-1',
        voidReason: 'Salah setor',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
    expect(received.ledger.reverseJournal).not.toHaveBeenCalled()

    const draft = createHarness({
      activeDeposit: { depositNumber: 'STR-202612-0003', status: 'DRAFT' },
    })
    const voided = await draft.useCase.execute({
      id: 'tx-1',
      voidReason: 'Masih draft',
      actorId: ACTOR_ID,
    })
    expect(voided.status).toBe('VOIDED')
  })
})
