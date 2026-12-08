import type { PrismaService } from '../../../../core/database/prisma.service.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import {
  SAVINGS_ACCOUNT_SORT_KEYS,
  SAVINGS_TX_SORT_KEYS,
  type SavingsAccountSortKey,
  type SavingsTxSortKey,
  type SortOrder,
} from '../../../domain/repositories/savings.repository.js'
import { PrismaSavingsRepository } from './prisma-savings.repository.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

function makeAccountRow(overrides?: Record<string, unknown>) {
  return {
    id: 'sav-1',
    userId: 'user-1',
    currentBalance: { toString: () => '100000.00' },
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function makeTxRow(overrides?: Record<string, unknown>) {
  return {
    id: 'tx-1',
    slipNumber: 'TAB-202612-0001',
    savingsAccountId: 'sav-1',
    transactionDate: NOW,
    type: 'DEPOSIT',
    cashAccountId: 'cash-1',
    amount: { toString: () => '100000.00' },
    balanceAfter: { toString: () => '100000.00' },
    note: null,
    status: 'POSTED',
    voidReason: null,
    processedBy: 'actor-1',
    journalEntryId: 'j-1',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('PrismaSavingsRepository', () => {
  it.each<[SavingsAccountSortKey, SortOrder]>([
    ['currentBalance', 'asc'],
    ['currentBalance', 'desc'],
    ['updatedAt', 'asc'],
    ['updatedAt', 'desc'],
    ['createdAt', 'asc'],
    ['createdAt', 'desc'],
  ])(
    'appends id secondary sort key on account pagination for sortBy=%s sortOrder=%s and returns totalSavingsLiabilityCents',
    async (sortBy, sortOrder) => {
      expect(SAVINGS_ACCOUNT_SORT_KEYS).toContain(sortBy)
      const studentSavingsAccount = {
        findMany: vi.fn().mockResolvedValue([makeAccountRow()]),
        count: vi.fn().mockResolvedValue(1),
        aggregate: vi.fn().mockResolvedValue({
          _sum: { currentBalance: { toString: () => '250000.00' } },
        }),
      }
      const repo = new PrismaSavingsRepository({
        studentSavingsAccount,
      } as unknown as PrismaService)

      const res = await repo.findPaginatedAccounts({
        page: 1,
        limit: 10,
        sortBy,
        sortOrder,
        userIds: ['user-1'],
        isActive: true,
      })

      expect(studentSavingsAccount.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: { in: ['user-1'] }, isActive: true },
          orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
        }),
      )
      expect(res.data[0]?.currentBalanceCents).toBe(100_000_00n)
      expect(res.meta.totalSavingsLiabilityCents).toBe(250_000_00n)
    },
  )

  it.each<[SavingsTxSortKey, SortOrder]>([
    ['transactionDate', 'asc'],
    ['transactionDate', 'desc'],
    ['slipNumber', 'asc'],
    ['slipNumber', 'desc'],
    ['amount', 'asc'],
    ['amount', 'desc'],
    ['createdAt', 'asc'],
    ['createdAt', 'desc'],
  ])(
    'appends createdAt and id tie-breakers on transaction pagination for sortBy=%s sortOrder=%s and uses lt upper bound',
    async (sortBy, sortOrder) => {
      expect(SAVINGS_TX_SORT_KEYS).toContain(sortBy)
      const studentSavingsTransaction = {
        findMany: vi.fn().mockResolvedValue([makeTxRow()]),
        count: vi.fn().mockResolvedValue(1),
      }
      const repo = new PrismaSavingsRepository({
        studentSavingsTransaction,
      } as unknown as PrismaService)

      const fromDate = new Date('2026-12-01T00:00:00.000Z')
      const toDate = new Date('2026-12-04T00:00:00.000Z')

      const res = await repo.findPaginatedTransactions({
        savingsAccountId: 'sav-1',
        page: 2,
        limit: 5,
        sortBy,
        sortOrder,
        type: 'DEPOSIT',
        status: 'POSTED',
        fromDate,
        toDate,
      })

      expect(res.data[0]?.amountCents).toBe(100_000_00n)
      expect(studentSavingsTransaction.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 5,
          take: 5,
          where: {
            savingsAccountId: 'sav-1',
            type: 'DEPOSIT',
            status: 'POSTED',
            transactionDate: {
              gte: fromDate,
              lt: new Date('2026-12-05T00:00:00.000Z'),
            },
          },
          orderBy: [
            { [sortBy]: sortOrder },
            { createdAt: sortOrder },
            { id: sortOrder },
          ],
        }),
      )
    },
  )

  it('locks rows FOR UPDATE in findOrCreateAccountForUpdate, findAccountByUserIdForUpdate, and findAccountByTransactionIdForUpdate', async () => {
    const txClient = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      $queryRaw: vi
        .fn()
        .mockResolvedValueOnce([{ id: 'sav-1' }])
        .mockResolvedValueOnce([{ id: 'sav-1' }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ savings_account_id: 'sav-1' }])
        .mockResolvedValueOnce([{ id: 'sav-1' }])
        .mockResolvedValueOnce([{ id: 'tx-1' }])
        .mockResolvedValueOnce([]),
      studentSavingsAccount: {
        findUnique: vi.fn().mockResolvedValue(makeAccountRow()),
      },
    }
    const repo = new PrismaSavingsRepository({} as PrismaService)
    const tx = txClient as unknown as LedgerTx

    const ensured = await repo.findOrCreateAccountForUpdate('user-1', tx)
    expect(ensured.id).toBe('sav-1')
    expect(txClient.$executeRaw).toHaveBeenCalledTimes(1)

    expect((await repo.findAccountByUserIdForUpdate('user-1', tx))?.id).toBe(
      'sav-1',
    )
    expect(
      await repo.findAccountByUserIdForUpdate('user-missing', tx),
    ).toBeNull()

    expect(
      (await repo.findAccountByTransactionIdForUpdate('tx-1', tx))?.id,
    ).toBe('sav-1')
    expect(
      await repo.findAccountByTransactionIdForUpdate('tx-missing', tx),
    ).toBeNull()
  })

  it('inserts or voids transaction and recalculates subsequent POSTED balanceAfter and currentBalance', async () => {
    const tx1 = makeTxRow({
      id: 'tx-1',
      type: 'DEPOSIT',
      amount: { toString: () => '100000.00' },
      balanceAfter: { toString: () => '100000.00' },
    })
    const tx2 = makeTxRow({
      id: 'tx-2',
      slipNumber: 'TAB-202612-0002',
      type: 'WITHDRAWAL',
      amount: { toString: () => '40000.00' },
      balanceAfter: { toString: () => '60000.00' },
    })
    const tx3 = makeTxRow({
      id: 'tx-3',
      slipNumber: 'TAB-202612-0003',
      type: 'WITHDRAWAL',
      amount: { toString: () => '20000.00' },
      balanceAfter: { toString: () => '40000.00' },
    })

    const txClient = {
      studentSavingsTransaction: {
        create: vi.fn().mockResolvedValue(tx1),
        findMany: vi
          .fn()
          .mockResolvedValueOnce([tx1])
          .mockResolvedValueOnce([tx1, tx3]),
        findUniqueOrThrow: vi
          .fn()
          .mockResolvedValueOnce(tx1)
          .mockResolvedValueOnce({
            ...tx2,
            status: 'VOIDED',
            voidReason: 'Salah',
          }),
        update: vi
          .fn()
          .mockResolvedValue({ ...tx2, status: 'VOIDED', voidReason: 'Salah' }),
      },
      studentSavingsAccount: {
        update: vi.fn().mockResolvedValue(makeAccountRow()),
      },
    }

    const repo = new PrismaSavingsRepository({} as PrismaService)
    const tx = txClient as unknown as LedgerTx

    const created = await repo.recordTransactionAndRecalculate(
      {
        id: 'tx-1',
        slipNumber: 'TAB-202612-0001',
        savingsAccountId: 'sav-1',
        transactionDate: NOW,
        type: 'DEPOSIT',
        cashAccountId: 'cash-1',
        amountCents: 100_000_00n,
        balanceAfterCents: 100_000_00n,
        note: null,
        processedBy: 'actor-1',
        journalEntryId: 'j-1',
      },
      tx,
    )
    expect(created.balanceAfterCents).toBe(100_000_00n)
    expect(txClient.studentSavingsAccount.update).toHaveBeenCalledWith({
      where: { id: 'sav-1' },
      data: { currentBalance: '100000.00' },
    })

    const voided = await repo.markVoidedAndRecalculate(
      { id: 'tx-2', savingsAccountId: 'sav-1', voidReason: 'Salah' },
      tx,
    )
    expect(voided.status).toBe('VOIDED')
    expect(txClient.studentSavingsTransaction.update).toHaveBeenCalledWith({
      where: { id: 'tx-3' },
      data: { balanceAfter: '80000.00' },
    })
    expect(txClient.studentSavingsAccount.update).toHaveBeenLastCalledWith({
      where: { id: 'sav-1' },
      data: { currentBalance: '80000.00' },
    })
  })

  it('throws 409 INSUFFICIENT_SAVINGS_BALANCE during markVoidedAndRecalculate when remaining posted history hits negative intermediate balance', async () => {
    const day2Wdr = makeTxRow({
      id: 'tx-2',
      type: 'WITHDRAWAL',
      amount: { toString: () => '70000.00' },
      balanceAfter: { toString: () => '30000.00' },
    })
    const day3Dep = makeTxRow({
      id: 'tx-3',
      type: 'DEPOSIT',
      amount: { toString: () => '100000.00' },
      balanceAfter: { toString: () => '130000.00' },
    })
    const txClient = {
      studentSavingsTransaction: {
        update: vi.fn().mockResolvedValue({}),
        findMany: vi.fn().mockResolvedValue([day2Wdr, day3Dep]),
        findUniqueOrThrow: vi
          .fn()
          .mockResolvedValue(makeTxRow({ id: 'tx-1', status: 'VOIDED' })),
      },
      studentSavingsAccount: {
        update: vi.fn(),
      },
    }
    const repo = new PrismaSavingsRepository({} as PrismaService)

    await expect(
      repo.markVoidedAndRecalculate(
        {
          id: 'tx-1',
          savingsAccountId: 'sav-1',
          voidReason: 'Out of order void',
        },
        txClient as unknown as LedgerTx,
      ),
    ).rejects.toMatchObject({
      status: 409,
      code: 'INSUFFICIENT_SAVINGS_BALANCE',
    })
    expect(txClient.studentSavingsAccount.update).not.toHaveBeenCalled()
  })
})
