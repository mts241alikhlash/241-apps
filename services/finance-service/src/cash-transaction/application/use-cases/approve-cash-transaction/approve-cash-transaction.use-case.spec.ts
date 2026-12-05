import {
  ConflictException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  BudgetCheckResult,
  IBudgetCheckPort,
} from '../../../../budget/domain/repositories/budget-check.port.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostedJournal,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { ApproveCashTransactionUseCase } from './approve-cash-transaction.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CASH_ACCOUNT_ID = '22222222-2222-4222-8222-222222222201'
const CASH_COA_ID = '33333333-3333-4333-8333-333333331101'
const FUND_SPP_ID = '44444444-4444-4444-8444-444444444401'
const CAT_OUTFLOW_ID = '55555555-5555-4555-8555-555555555502'
const EXP_COA_ID = '33333333-3333-4333-8333-333333335106'
const TX_DATE = new Date('2026-12-04T00:00:00.000Z')
const NOW = new Date('2026-12-04T02:00:00.000Z')

function pendingTx(
  status: CashTransactionRecord['status'] = 'PENDING_APPROVAL',
): CashTransactionRecord {
  return {
    id: 'tx-1',
    documentNumber: 'KK-202612-0001',
    direction: 'OUTFLOW',
    transactionDate: TX_DATE,
    cashAccountId: CASH_ACCOUNT_ID,
    fundId: FUND_SPP_ID,
    categoryId: CAT_OUTFLOW_ID,
    amountCents: 300_000_00n,
    description: 'Pembayaran listrik',
    counterparty: 'PLN',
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

function createHarness(
  initial: CashTransactionRecord,
  budgetResult: Partial<BudgetCheckResult> = {},
) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedInputs: PostJournalInput[] = []

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn((input: PostJournalInput): Promise<PostedJournal> => {
      postedInputs.push(input)
      return Promise.resolve({
        id: 'journal-out-1',
        entryNumber: input.entryNumber ?? 'KK-202612-0001',
        entryDate: input.entryDate,
        description: input.description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: null,
        status: 'POSTED',
        reversesEntryId: null,
        reversedByEntryId: null,
        createdBy: input.createdBy,
        createdAt: NOW,
        lines: [],
      })
    }),
    reverseJournal: vi.fn(),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
  }

  const cashTransactions = {
    findByIdForUpdate: vi.fn().mockResolvedValue(initial),
    approve: vi.fn((input) =>
      Promise.resolve({
        ...initial,
        status: 'APPROVED' as const,
        approvedBy: input.approvedBy,
        approvedAt: input.approvedAt,
        journalEntryId: input.journalEntryId,
        budgetWarningConfirmed: input.budgetWarningConfirmed,
      }),
    ),
  } as unknown as ICashTransactionRepository

  const cashAccounts = {
    findById: vi.fn().mockResolvedValue({
      id: CASH_ACCOUNT_ID,
      coaAccountId: CASH_COA_ID,
      isActive: true,
    }),
  } as unknown as ICashAccountRepository

  const funds = {
    findById: vi.fn().mockResolvedValue({
      id: FUND_SPP_ID,
      kind: 'OPERATIONAL',
      isActive: true,
    }),
  } as unknown as IFundRepository

  const categories = {
    findById: vi.fn().mockResolvedValue({
      id: CAT_OUTFLOW_ID,
      fundId: FUND_SPP_ID,
      direction: 'OUTFLOW',
      coaAccountId: EXP_COA_ID,
      isActive: true,
    }),
  } as unknown as ITransactionCategoryRepository

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const budgetCheck: IBudgetCheckPort = {
    checkOutflow: vi.fn().mockResolvedValue({
      hasActiveBudget: false,
      budgetPlanId: null,
      budgetLineId: null,
      plannedAmountCents: null,
      realizedBeforeCents: 0n,
      projectedAmountCents: initial.amountCents,
      overageCents: 0n,
      exceeded: false,
      ...budgetResult,
    }),
  }

  const useCase = new ApproveCashTransactionUseCase(
    ledger,
    cashTransactions,
    cashAccounts,
    funds,
    categories,
    budgetCheck,
    auditLog,
  )

  return {
    useCase,
    ledger,
    cashTransactions,
    budgetCheck,
    auditLog,
    postedInputs,
  }
}

describe('ApproveCashTransactionUseCase', () => {
  it('approves PENDING_APPROVAL outflow, posts CASH_OUTFLOW with checkBalances: true (pooled), and audits', async () => {
    const { useCase, postedInputs, auditLog } = createHarness(pendingTx())

    const approved = await useCase.execute({
      id: 'tx-1',
      actorId: ACTOR_ID,
      confirmOverBudget: true,
    })

    expect(approved.status).toBe('APPROVED')
    expect(approved.journalEntryId).toBe('journal-out-1')
    expect(approved.approvedBy).toBe(ACTOR_ID)
    expect(approved.budgetWarningConfirmed).toBe(true)

    expect(postedInputs[0]).toMatchObject({
      entryDate: TX_DATE,
      entryNumber: 'KK-202612-0001',
      sourceType: 'CASH_OUTFLOW',
      sourceId: 'tx-1',
      checkBalances: true,
      lines: [
        {
          accountId: EXP_COA_ID,
          fundId: FUND_SPP_ID,
          categoryId: CAT_OUTFLOW_ID,
          debitCents: 300_000_00n,
          creditCents: 0n,
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 0n,
          creditCents: 300_000_00n,
        },
      ],
    })
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.approve',
        resourceId: 'tx-1',
      }),
    )
  })

  it('propagates 409 INSUFFICIENT_BALANCE when either cash account or fund pool is short', async () => {
    const { useCase, ledger, cashTransactions } = createHarness(pendingTx())
    vi.mocked(ledger.postJournal).mockRejectedValueOnce(
      new ApiConflictException(
        'INSUFFICIENT_BALANCE',
        'Insufficient cash account balance',
      ),
    )

    await expect(
      useCase.execute({ id: 'tx-1', actorId: ACTOR_ID }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })
    expect(cashTransactions.approve).not.toHaveBeenCalled()
  })

  it.each(['DRAFT', 'APPROVED', 'REJECTED', 'VOIDED'] as const)(
    'rejects approving %s transaction with 409 ConflictException',
    async (status) => {
      const { useCase, ledger } = createHarness(pendingTx(status))

      await expect(
        useCase.execute({ id: 'tx-1', actorId: ACTOR_ID }),
      ).rejects.toThrow(ConflictException)
      expect(ledger.postJournal).not.toHaveBeenCalled()
    },
  )

  it('rejects approving an INFLOW transaction defensively with 409 ConflictException', async () => {
    const { useCase, ledger } = createHarness({
      ...pendingTx('PENDING_APPROVAL'),
      direction: 'INFLOW',
    })

    await expect(
      useCase.execute({ id: 'tx-1', actorId: ACTOR_ID }),
    ).rejects.toThrow(ConflictException)
    expect(ledger.postJournal).not.toHaveBeenCalled()
  })

  it('returns approved transaction even if audit log fails after commit', async () => {
    const { useCase, auditLog } = createHarness(pendingTx())
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity-service down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({ id: 'tx-1', actorId: ACTOR_ID })
      expect(result.status).toBe('APPROVED')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('throws 409 OVER_BUDGET_CONFIRMATION_REQUIRED when OUTFLOW exceeds BudgetLine without confirmOverBudget', async () => {
    const { useCase, ledger, cashTransactions } = createHarness(pendingTx(), {
      hasActiveBudget: true,
      budgetPlanId: 'plan-1',
      budgetLineId: 'line-1',
      plannedAmountCents: 200_000_00n,
      realizedBeforeCents: 0n,
      projectedAmountCents: 300_000_00n,
      overageCents: 100_000_00n,
      exceeded: true,
    })

    await expect(
      useCase.execute({ id: 'tx-1', actorId: ACTOR_ID }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'OVER_BUDGET_CONFIRMATION_REQUIRED',
    })
    expect(ledger.postJournal).not.toHaveBeenCalled()
    expect(cashTransactions.approve).not.toHaveBeenCalled()
  })

  it('approves over-budget OUTFLOW with budgetWarningConfirmed = true and writes AuditLog when confirmOverBudget is true', async () => {
    const { useCase, auditLog } = createHarness(pendingTx(), {
      hasActiveBudget: true,
      budgetPlanId: 'plan-1',
      budgetLineId: 'line-1',
      plannedAmountCents: 200_000_00n,
      realizedBeforeCents: 0n,
      projectedAmountCents: 300_000_00n,
      overageCents: 100_000_00n,
      exceeded: true,
    })

    const approved = await useCase.execute({
      id: 'tx-1',
      actorId: ACTOR_ID,
      confirmOverBudget: true,
    })

    expect(approved.status).toBe('APPROVED')
    expect(approved.budgetWarningConfirmed).toBe(true)
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.approve',
        metadata: expect.objectContaining({
          budgetWarningConfirmed: true,
          budgetPlanId: 'plan-1',
        }),
      }),
    )
  })
})
