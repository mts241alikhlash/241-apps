import { ConflictException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { SubmitCashTransactionUseCase } from './submit-cash-transaction.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function sampleTx(
  status: CashTransactionRecord['status'],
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
    description: 'Pengeluaran ATK',
    counterparty: null,
    proofFileId: null,
    proofFile: null,
    status,
    budgetWarningConfirmed: false,
    createdBy: ACTOR_ID,
    submittedAt: null,
    approvedBy: null,
    approvedAt: null,
    rejectionReason: status === 'REJECTED' ? 'Lampirkan nota' : null,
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
    assertOpenPeriod: vi.fn().mockResolvedValue(undefined),
  } as unknown as ILedgerPort

  const cashTransactions = {
    findByIdForUpdate: vi.fn().mockResolvedValue(initial),
    submit: vi.fn((input) =>
      Promise.resolve({
        ...initial,
        status: 'PENDING_APPROVAL' as const,
        submittedAt: input.submittedAt,
        rejectionReason: null,
      }),
    ),
  } as unknown as ICashTransactionRepository

  const cashAccounts = {
    findById: vi.fn().mockResolvedValue({
      id: 'cash-1',
      isActive: true,
    }),
  } as unknown as ICashAccountRepository

  const funds = {
    findById: vi.fn().mockResolvedValue({
      id: 'fund-1',
      kind: 'OPERATIONAL',
      isActive: true,
    }),
  } as unknown as IFundRepository

  const categories = {
    findById: vi.fn().mockResolvedValue({
      id: 'cat-1',
      fundId: 'fund-1',
      direction: 'OUTFLOW',
      isActive: true,
    }),
  } as unknown as ITransactionCategoryRepository

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new SubmitCashTransactionUseCase(
    ledger,
    cashTransactions,
    cashAccounts,
    funds,
    categories,
    auditLog,
  )

  return { useCase, ledger, cashTransactions }
}

describe('SubmitCashTransactionUseCase', () => {
  it('submits DRAFT and REJECTED outflow to PENDING_APPROVAL after verifying open period', async () => {
    for (const status of ['DRAFT', 'REJECTED'] as const) {
      const { useCase, ledger } = createHarness(sampleTx(status))
      const result = await useCase.execute({ id: 'tx-1', actorId: ACTOR_ID })

      expect(result.status).toBe('PENDING_APPROVAL')
      expect(result.rejectionReason).toBeNull()
      expect(ledger.assertOpenPeriod).toHaveBeenCalled()
    }
  })

  it('rejects submit when fiscal period is closed with 409 PERIOD_CLOSED', async () => {
    const { useCase, ledger, cashTransactions } = createHarness(
      sampleTx('DRAFT'),
    )
    vi.mocked(ledger.assertOpenPeriod).mockRejectedValueOnce(
      new ApiConflictException('PERIOD_CLOSED', 'Period is closed'),
    )

    await expect(
      useCase.execute({ id: 'tx-1', actorId: ACTOR_ID }),
    ).rejects.toMatchObject({ code: 'PERIOD_CLOSED' })
    expect(cashTransactions.submit).not.toHaveBeenCalled()
  })

  it('rejects submitting APPROVED or PENDING_APPROVAL with 409', async () => {
    const { useCase } = createHarness(sampleTx('APPROVED'))
    await expect(
      useCase.execute({ id: 'tx-1', actorId: ACTOR_ID }),
    ).rejects.toThrow(ConflictException)
  })
})
