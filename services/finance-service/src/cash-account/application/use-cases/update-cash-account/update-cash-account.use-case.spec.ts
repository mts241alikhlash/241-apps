import { ConflictException, NotFoundException } from '@nestjs/common'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashAccount } from '../../../domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'
import { UpdateCashAccountUseCase } from './update-cash-account.use-case.js'

function makeCashAccount(overrides: Partial<CashAccount> = {}): CashAccount {
  return {
    id: 'ca-1',
    code: 'KAS_TUNAI',
    name: 'Kas Tunai Bendahara',
    type: 'CASH',
    bankName: null,
    accountNumber: null,
    accountHolder: null,
    coaAccountId: 'coa-1101',
    isDefault: true,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('UpdateCashAccountUseCase', () => {
  it('updates fields, checks duplicate code, and returns live balance', async () => {
    const ca1 = makeCashAccount()
    const ca2 = makeCashAccount({
      id: 'ca-2',
      code: 'BANK_BSI',
      isDefault: false,
    })
    const repo = {
      findById: vi.fn((id: string) =>
        Promise.resolve([ca1, ca2].find((x) => x.id === id) ?? null),
      ),
      findByCode: vi.fn((code: string) =>
        Promise.resolve([ca1, ca2].find((x) => x.code === code) ?? null),
      ),
      update: vi.fn((id: string, data: Record<string, unknown>) =>
        Promise.resolve({ ...ca2, id, ...data }),
      ),
    } as unknown as ICashAccountRepository
    const ledger = {
      withTransaction: vi.fn((fn: (tx: LedgerTx) => Promise<unknown>) =>
        fn({ $executeRaw: vi.fn() }),
      ),
      getBalancesSnapshot: vi.fn().mockResolvedValue({
        cashAccountBalances: new Map([['ca-2', 500_000_00n]]),
        fundCashBalances: new Map(),
      }),
    } as unknown as ILedgerPort

    const useCase = new UpdateCashAccountUseCase(repo, ledger)

    await expect(useCase.execute('missing', { name: 'X' })).rejects.toThrow(
      NotFoundException,
    )

    await expect(
      useCase.execute('ca-2', { code: 'KAS_TUNAI' }),
    ).rejects.toThrow(ConflictException)

    const updated = await useCase.execute('ca-2', {
      name: 'Bank BSI Baru',
      isDefault: true,
    })
    expect(updated.name).toBe('Bank BSI Baru')
    expect(updated.isDefault).toBe(true)
    expect(updated.balanceCents).toBe(500_000_00n)
  })
})
