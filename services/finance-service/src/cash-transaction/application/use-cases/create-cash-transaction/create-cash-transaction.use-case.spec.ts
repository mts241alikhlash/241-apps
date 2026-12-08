import {
  BadRequestException,
  ForbiddenException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  BudgetCheckResult,
  IBudgetCheckPort,
} from '../../../../budget/domain/repositories/budget-check.port.js'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../../fund/domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostedJournal,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type {
  CreateCashTransactionRepoInput,
  ICashTransactionRepository,
} from '../../../domain/repositories/cash-transaction.repository.js'
import { CreateCashTransactionUseCase } from './create-cash-transaction.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CASH_ACCOUNT_ID = '22222222-2222-4222-8222-222222222201'
const CASH_COA_ID = '33333333-3333-4333-8333-333333331101'
const FUND_SPP_ID = '44444444-4444-4444-8444-444444444401'
const FUND_SAVINGS_ID = '44444444-4444-4444-8444-444444444404'
const CAT_INFLOW_ID = '55555555-5555-4555-8555-555555555501'
const CAT_OUTFLOW_ID = '55555555-5555-4555-8555-555555555502'
const REV_COA_ID = '33333333-3333-4333-8333-333333334101'
const EXP_COA_ID = '33333333-3333-4333-8333-333333335106'
const TX_DATE = new Date('2026-12-04T00:00:00.000Z')
const NOW = new Date('2026-12-04T01:00:00.000Z')

const CASH_ACCOUNT: CashAccount = {
  id: CASH_ACCOUNT_ID,
  code: 'KAS_TUNAI',
  name: 'Kas Tunai Bendahara',
  type: 'CASH',
  bankName: null,
  accountNumber: null,
  accountHolder: null,
  coaAccountId: CASH_COA_ID,
  isDefault: true,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const FUND_SPP: Fund = {
  id: FUND_SPP_ID,
  code: 'SPP',
  name: 'SPP & Operasional',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 1,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const FUND_SAVINGS: Fund = {
  ...FUND_SPP,
  id: FUND_SAVINGS_ID,
  code: 'TABUNGAN',
  name: 'Tabungan Santri',
  restriction: 'RESTRICTED',
  kind: 'SAVINGS',
  isSystem: true,
}

const CAT_INFLOW: TransactionCategory = {
  id: CAT_INFLOW_ID,
  fundId: FUND_SPP_ID,
  code: 'PEMASUKAN_LAINNYA',
  name: 'Pemasukan Lainnya',
  direction: 'INFLOW',
  scope: 'GENERAL',
  coaAccountId: REV_COA_ID,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CAT_OUTFLOW: TransactionCategory = {
  id: CAT_OUTFLOW_ID,
  fundId: FUND_SPP_ID,
  code: 'OPERASIONAL_UTILITAS',
  name: 'Operasional',
  direction: 'OUTFLOW',
  scope: 'EXTERNAL',
  coaAccountId: EXP_COA_ID,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function createHarness(budgetResult: Partial<BudgetCheckResult> = {}) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedInputs: PostJournalInput[] = []
  const createdRecords: CreateCashTransactionRepoInput[] = []
  let seq = 0

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    nextDocumentNumber: vi.fn((_tx, prefix) => {
      seq += 1
      return Promise.resolve(`${prefix}-202612-000${seq}`)
    }),
    assertOpenPeriod: vi.fn().mockResolvedValue(undefined),
    postJournal: vi.fn((input: PostJournalInput): Promise<PostedJournal> => {
      postedInputs.push(input)
      return Promise.resolve({
        id: 'journal-entry-1',
        entryNumber: input.entryNumber ?? 'KM-202612-0001',
        entryDate: input.entryDate,
        description: input.description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: input.sourceRef ?? null,
        status: 'POSTED',
        reversesEntryId: null,
        reversedByEntryId: null,
        createdBy: input.createdBy,
        createdAt: NOW,
        lines: [],
      })
    }),
    reverseJournal: vi.fn(),
    getBalancesSnapshot: vi.fn(),
  }

  const cashTransactions: ICashTransactionRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIdForUpdate: vi.fn(),
    create: vi.fn(
      (
        input: CreateCashTransactionRepoInput,
      ): Promise<CashTransactionRecord> => {
        createdRecords.push(input)
        return Promise.resolve({
          id: input.id,
          documentNumber: input.documentNumber,
          direction: input.direction,
          transactionDate: input.transactionDate,
          cashAccountId: input.cashAccountId,
          fundId: input.fundId,
          categoryId: input.categoryId,
          amountCents: input.amountCents,
          description: input.description,
          counterparty: input.counterparty,
          proofFileId: null,
          proofFile: null,
          status: input.status,
          budgetWarningConfirmed: input.budgetWarningConfirmed,
          createdBy: input.createdBy,
          submittedAt: input.submittedAt,
          approvedBy: input.approvedBy,
          approvedAt: input.approvedAt,
          rejectionReason: null,
          voidReason: null,
          journalEntryId: input.journalEntryId,
          createdAt: NOW,
          updatedAt: NOW,
        })
      },
    ),
    update: vi.fn(),
    submit: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    void: vi.fn(),
    attachProofFile: vi.fn(),
    findActiveDepositForCashTransaction: vi.fn().mockResolvedValue(null),
  }

  const cashAccounts: ICashAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn().mockResolvedValue(CASH_ACCOUNT),
    findByCode: vi.fn(),
    findByCoaAccountId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }

  const funds: IFundRepository = {
    findAll: vi.fn(),
    findById: vi.fn((id: string) => {
      if (id === FUND_SPP_ID) return Promise.resolve(FUND_SPP)
      if (id === FUND_SAVINGS_ID) return Promise.resolve(FUND_SAVINGS)
      return Promise.resolve(null)
    }),
    findByIds: vi.fn(),
    findByCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    getUsage: vi.fn(),
  }

  const categories: ITransactionCategoryRepository = {
    findAllByFund: vi.fn(),
    findById: vi.fn((id: string) => {
      if (id === CAT_INFLOW_ID) return Promise.resolve(CAT_INFLOW)
      if (id === CAT_OUTFLOW_ID) return Promise.resolve(CAT_OUTFLOW)
      return Promise.resolve(null)
    }),
    findByIdInFund: vi.fn(),
    findByCodeInFund: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
  }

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
      projectedAmountCents: 0n,
      overageCents: 0n,
      exceeded: false,
      ...budgetResult,
    }),
  }

  const useCase = new CreateCashTransactionUseCase(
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
    cashAccounts,
    funds,
    categories,
    budgetCheck,
    auditLog,
    postedInputs,
    createdRecords,
  }
}

describe('CreateCashTransactionUseCase', () => {
  it('immediately posts INFLOW as APPROVED with KM-YYYYMM-NNNN and Dr Cash / Cr Category [fundId, categoryId]', async () => {
    const { useCase, postedInputs, auditLog } = createHarness()

    const result = await useCase.execute({
      direction: 'INFLOW',
      transactionDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fundId: FUND_SPP_ID,
      categoryId: CAT_INFLOW_ID,
      amountCents: 250_000_00n,
      description: '  Donasi wali santri  ',
      counterparty: 'H. Ahmad',
      confirmOverBudget: true,
      actorId: ACTOR_ID,
      canApprove: false,
      canSubmit: true,
    })

    expect(result.status).toBe('APPROVED')
    expect(result.budgetWarningConfirmed).toBe(false)
    expect(result.documentNumber).toBe('KM-202612-0001')
    expect(result.journalEntryId).toBe('journal-entry-1')
    expect(result.approvedBy).toBe(ACTOR_ID)

    expect(postedInputs).toHaveLength(1)
    expect(postedInputs[0]).toMatchObject({
      entryDate: TX_DATE,
      entryNumber: 'KM-202612-0001',
      sourceType: 'CASH_INFLOW',
      checkBalances: false,
      lines: [
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 250_000_00n,
          creditCents: 0n,
        },
        {
          accountId: REV_COA_ID,
          fundId: FUND_SPP_ID,
          categoryId: CAT_INFLOW_ID,
          debitCents: 0n,
          creditCents: 250_000_00n,
        },
      ],
    })
    expect(auditLog.create).toHaveBeenCalled()
  })

  it('creates OUTFLOW as DRAFT without posting journal when caller lacks approve permission', async () => {
    const { useCase, ledger, postedInputs } = createHarness()

    const result = await useCase.execute({
      direction: 'OUTFLOW',
      transactionDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fundId: FUND_SPP_ID,
      categoryId: CAT_OUTFLOW_ID,
      amountCents: 120_000_00n,
      description: 'Beli ATK kantor',
      actorId: ACTOR_ID,
      canApprove: false,
      canSubmit: true,
    })

    expect(result.status).toBe('DRAFT')
    expect(result.documentNumber).toBe('KK-202612-0001')
    expect(result.journalEntryId).toBeNull()
    expect(result.submittedAt).toBeNull()
    expect(ledger.assertOpenPeriod).toHaveBeenCalled()
    expect(postedInputs).toHaveLength(0)
  })

  it('creates OUTFLOW directly as PENDING_APPROVAL when submitImmediately is true and caller has submit permission', async () => {
    const { useCase, postedInputs } = createHarness()

    const result = await useCase.execute({
      direction: 'OUTFLOW',
      transactionDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fundId: FUND_SPP_ID,
      categoryId: CAT_OUTFLOW_ID,
      amountCents: 120_000_00n,
      description: 'Beli ATK kantor',
      submitImmediately: true,
      actorId: ACTOR_ID,
      canApprove: false,
      canSubmit: true,
    })

    expect(result.status).toBe('PENDING_APPROVAL')
    expect(result.submittedAt).toBeInstanceOf(Date)
    expect(result.journalEntryId).toBeNull()
    expect(postedInputs).toHaveLength(0)
  })

  it('throws 403 ForbiddenException when approveImmediately is true without finance-transactions.approve', async () => {
    const { useCase, ledger, cashTransactions } = createHarness()

    await expect(
      useCase.execute({
        direction: 'OUTFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SPP_ID,
        categoryId: CAT_OUTFLOW_ID,
        amountCents: 120_000_00n,
        description: 'Direct approve attempt',
        approveImmediately: true,
        actorId: ACTOR_ID,
        canApprove: false,
        canSubmit: true,
      }),
    ).rejects.toThrow(ForbiddenException)

    expect(ledger.postJournal).not.toHaveBeenCalled()
    expect(cashTransactions.create).not.toHaveBeenCalled()
  })

  it('immediately posts OUTFLOW with checkBalances: true when approveImmediately is true and caller holds approve permission', async () => {
    const { useCase, postedInputs, auditLog } = createHarness()

    const result = await useCase.execute({
      direction: 'OUTFLOW',
      transactionDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fundId: FUND_SPP_ID,
      categoryId: CAT_OUTFLOW_ID,
      amountCents: 175_000_00n,
      description: 'Bayar listrik bulan ini',
      counterparty: 'PLN',
      approveImmediately: true,
      confirmOverBudget: true,
      actorId: ACTOR_ID,
      canApprove: true,
      canSubmit: true,
    })

    expect(result.status).toBe('APPROVED')
    expect(result.documentNumber).toBe('KK-202612-0001')
    expect(result.journalEntryId).toBe('journal-entry-1')
    expect(result.budgetWarningConfirmed).toBe(true)
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'finance-transactions.approve',
        metadata: expect.objectContaining({
          journalEntryId: 'journal-entry-1',
          budgetWarningConfirmed: true,
        }),
      }),
    )
    expect(postedInputs[0]).toMatchObject({
      sourceType: 'CASH_OUTFLOW',
      entryNumber: 'KK-202612-0001',
      checkBalances: true,
      lines: [
        {
          accountId: EXP_COA_ID,
          fundId: FUND_SPP_ID,
          categoryId: CAT_OUTFLOW_ID,
          debitCents: 175_000_00n,
          creditCents: 0n,
        },
        {
          accountId: CASH_COA_ID,
          fundId: FUND_SPP_ID,
          debitCents: 0n,
          creditCents: 175_000_00n,
        },
      ],
    })
  })

  it('propagates 409 INSUFFICIENT_BALANCE when ledger pooled balance check fails on immediate OUTFLOW approval', async () => {
    const { useCase, ledger, cashTransactions } = createHarness()
    vi.mocked(ledger.postJournal).mockRejectedValueOnce(
      new ApiConflictException(
        'INSUFFICIENT_BALANCE',
        'Insufficient fund cash balance',
      ),
    )

    await expect(
      useCase.execute({
        direction: 'OUTFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SPP_ID,
        categoryId: CAT_OUTFLOW_ID,
        amountCents: 500_000_00n,
        description: 'Over balance outflow',
        approveImmediately: true,
        actorId: ACTOR_ID,
        canApprove: true,
        canSubmit: true,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })

    expect(cashTransactions.create).not.toHaveBeenCalled()
  })

  it('rejects SAVINGS fund with 409 SAVINGS_TRANSFER_FORBIDDEN', async () => {
    const { useCase, ledger } = createHarness()

    await expect(
      useCase.execute({
        direction: 'INFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SAVINGS_ID,
        categoryId: CAT_INFLOW_ID,
        amountCents: 50_000_00n,
        description: 'Direct savings inflow forbidden',
        actorId: ACTOR_ID,
        canApprove: true,
        canSubmit: true,
      }),
    ).rejects.toMatchObject({ code: 'SAVINGS_TRANSFER_FORBIDDEN' })

    expect(ledger.postJournal).not.toHaveBeenCalled()
  })

  it('rejects missing refs, direction mismatch, non-positive amount, and blank description', async () => {
    const { useCase, cashAccounts } = createHarness()

    await expect(
      useCase.execute({
        direction: 'INFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SPP_ID,
        categoryId: CAT_OUTFLOW_ID,
        amountCents: 50_000_00n,
        description: 'Wrong category direction',
        actorId: ACTOR_ID,
        canApprove: true,
        canSubmit: true,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        direction: 'INFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SPP_ID,
        categoryId: CAT_INFLOW_ID,
        amountCents: 0n,
        description: 'Zero amount',
        actorId: ACTOR_ID,
        canApprove: true,
        canSubmit: true,
      }),
    ).rejects.toThrow(BadRequestException)

    vi.mocked(cashAccounts.findById).mockResolvedValueOnce(null)
    await expect(
      useCase.execute({
        direction: 'INFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SPP_ID,
        categoryId: CAT_INFLOW_ID,
        amountCents: 50_000_00n,
        description: 'Missing cash account',
        actorId: ACTOR_ID,
        canApprove: true,
        canSubmit: true,
      }),
    ).rejects.toThrow(NotFoundException)
  })

  it('still returns committed INFLOW when audit log write fails', async () => {
    const { useCase, auditLog } = createHarness()
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity-service down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({
        direction: 'INFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SPP_ID,
        categoryId: CAT_INFLOW_ID,
        amountCents: 100_000_00n,
        description: 'Inflow during audit outage',
        actorId: ACTOR_ID,
        canApprove: false,
        canSubmit: false,
      })

      expect(result.status).toBe('APPROVED')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('rejects immediate-approve OUTFLOW with 409 OVER_BUDGET_CONFIRMATION_REQUIRED without confirmOverBudget, allows DRAFT without check, and succeeds with confirmOverBudget: true', async () => {
    const exceeded = {
      hasActiveBudget: true,
      budgetPlanId: 'plan-1',
      budgetLineId: 'line-1',
      plannedAmountCents: 100_000_00n,
      realizedBeforeCents: 0n,
      projectedAmountCents: 175_000_00n,
      overageCents: 75_000_00n,
      exceeded: true,
    }
    const { useCase, ledger, cashTransactions, budgetCheck, auditLog } =
      createHarness(exceeded)

    await expect(
      useCase.execute({
        direction: 'OUTFLOW',
        transactionDate: TX_DATE,
        cashAccountId: CASH_ACCOUNT_ID,
        fundId: FUND_SPP_ID,
        categoryId: CAT_OUTFLOW_ID,
        amountCents: 175_000_00n,
        description: 'Over budget immediate',
        approveImmediately: true,
        actorId: ACTOR_ID,
        canApprove: true,
        canSubmit: true,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'OVER_BUDGET_CONFIRMATION_REQUIRED',
    })
    expect(ledger.postJournal).not.toHaveBeenCalled()
    expect(cashTransactions.create).not.toHaveBeenCalled()

    const draft = await useCase.execute({
      direction: 'OUTFLOW',
      transactionDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fundId: FUND_SPP_ID,
      categoryId: CAT_OUTFLOW_ID,
      amountCents: 175_000_00n,
      description: 'Draft not blocked',
      actorId: ACTOR_ID,
      canApprove: false,
      canSubmit: true,
    })
    expect(draft.status).toBe('DRAFT')
    expect(budgetCheck.checkOutflow).toHaveBeenCalledTimes(1)

    const confirmed = await useCase.execute({
      direction: 'OUTFLOW',
      transactionDate: TX_DATE,
      cashAccountId: CASH_ACCOUNT_ID,
      fundId: FUND_SPP_ID,
      categoryId: CAT_OUTFLOW_ID,
      amountCents: 175_000_00n,
      description: 'Confirmed over budget',
      approveImmediately: true,
      confirmOverBudget: true,
      actorId: ACTOR_ID,
      canApprove: true,
      canSubmit: true,
    })
    expect(confirmed.status).toBe('APPROVED')
    expect(confirmed.budgetWarningConfirmed).toBe(true)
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
