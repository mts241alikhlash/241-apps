import { ConflictException } from '@nestjs/common'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { UpdateCashTransactionUseCase } from './update-cash-transaction.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CASH_ACCOUNT_ID = '22222222-2222-4222-8222-222222222201'
const FUND_SPP_ID = '44444444-4444-4444-8444-444444444401'
const FUND_SAVINGS_ID = '44444444-4444-4444-8444-444444444404'
const CAT_OUTFLOW_ID = '55555555-5555-4555-8555-555555555502'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function sampleTx(
  status: CashTransactionRecord['status'],
): CashTransactionRecord {
  return {
    id: 'tx-1',
    documentNumber: 'KK-202612-0001',
    direction: 'OUTFLOW',
    transactionDate: NOW,
    cashAccountId: CASH_ACCOUNT_ID,
    fundId: FUND_SPP_ID,
    categoryId: CAT_OUTFLOW_ID,
    amountCents: 100_000_00n,
    description: 'Draft awal',
    counterparty: null,
    proofFileId: null,
    proofFile: null,
    status,
    budgetWarningConfirmed: false,
    createdBy: ACTOR_ID,
    submittedAt: null,
    approvedBy: null,
    approvedAt: null,
    rejectionReason: status === 'REJECTED' ? 'Perbaiki nominal' : null,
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
    update: vi.fn((_id, patch) =>
      Promise.resolve({
        ...initial,
        ...patch,
      }),
    ),
  } as unknown as ICashTransactionRepository

  const cashAccounts = {
    findById: vi.fn().mockResolvedValue({
      id: CASH_ACCOUNT_ID,
      isActive: true,
    }),
  } as unknown as ICashAccountRepository

  const funds = {
    findById: vi.fn((id: string) =>
      Promise.resolve(
        id === FUND_SAVINGS_ID
          ? { id, kind: 'SAVINGS', isActive: true }
          : { id: FUND_SPP_ID, kind: 'OPERATIONAL', isActive: true },
      ),
    ),
  } as unknown as IFundRepository

  const categories = {
    findById: vi.fn().mockResolvedValue({
      id: CAT_OUTFLOW_ID,
      fundId: FUND_SPP_ID,
      direction: 'OUTFLOW',
      isActive: true,
    }),
  } as unknown as ITransactionCategoryRepository

  const useCase = new UpdateCashTransactionUseCase(
    ledger,
    cashTransactions,
    cashAccounts,
    funds,
    categories,
  )
  return { useCase, cashTransactions, ledger }
}

describe('UpdateCashTransactionUseCase', () => {
  it('updates REJECTED transaction and resets status to DRAFT with cleared rejectionReason', async () => {
    const { useCase, cashTransactions } = createHarness(sampleTx('REJECTED'))

    const updated = await useCase.execute('tx-1', {
      amountCents: 150_000_00n,
      description: '  Nominal diperbaiki  ',
    })

    expect(updated.status).toBe('DRAFT')
    expect(updated.rejectionReason).toBeNull()
    expect(updated.amountCents).toBe(150_000_00n)
    expect(cashTransactions.update).toHaveBeenCalled()
  })

  it('rejects editing SAVINGS fund on update with 409 SAVINGS_TRANSFER_FORBIDDEN', async () => {
    const { useCase } = createHarness(sampleTx('DRAFT'))

    await expect(
      useCase.execute('tx-1', { fundId: FUND_SAVINGS_ID }),
    ).rejects.toMatchObject({ code: 'SAVINGS_TRANSFER_FORBIDDEN' })
  })

  it.each(['PENDING_APPROVAL', 'APPROVED', 'VOIDED'] as const)(
    'rejects updating %s transaction with 409 ConflictException',
    async (status) => {
      const { useCase, cashTransactions } = createHarness(sampleTx(status))

      await expect(
        useCase.execute('tx-1', { description: 'Cannot edit' }),
      ).rejects.toThrow(ConflictException)
      expect(cashTransactions.update).not.toHaveBeenCalled()
    },
  )
})
