import type { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashAccount } from '../../../domain/entities/cash-account.entity.js'
import type { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'
import { ListCashAccountsUseCase } from './list-cash-accounts.use-case.js'

const CASH_1: CashAccount = {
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
}

describe('ListCashAccountsUseCase', () => {
  it('enriches each cash account with its live ledger balance', async () => {
    const repo = {
      findAll: vi.fn().mockResolvedValue([CASH_1]),
    } as unknown as ICashAccountRepository
    const ledger = {
      getBalancesSnapshot: vi.fn().mockResolvedValue({
        cashAccountBalances: new Map([['ca-1', 1_250_000_00n]]),
        fundCashBalances: new Map(),
      }),
    } as unknown as ILedgerPort

    const useCase = new ListCashAccountsUseCase(repo, ledger)
    const result = await useCase.execute({})

    expect(result).toHaveLength(1)
    expect(result[0].balanceCents).toBe(1_250_000_00n)
  })
})
